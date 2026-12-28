import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createWriteStream,mkdirSync,watchFile } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { ZipFile } from 'yazl'
import { watch } from 'chokidar'
import { tree } from './library.js'
import { readConfig } from './i18n.js'
import { siteFolders,siteConfig,previewOptions,invalid } from './sites.js'

const records = new Map()
const waiting = new Map()
let queue=Promise.resolve()
let timer
const changes=new Set()
const snapshots=new Map()

export function status() {
  return Object.fromEntries(records)
}

function enqueue(id) {
  if (waiting.has(id)) return waiting.get(id)
  records.set(id,{state:'等待构建'})
  const job=queue.then(async ()=>{
    waiting.delete(id)
    const start=Date.now()
    records.set(id,{state:'构建中'})
    try {
      await promisify(execFile)(process.execPath,['build.js','--site',id],{
        env:{...process.env,AJ_DOCS_READONLY_INDEX:'1'}, maxBuffer:8*1024*1024
      })
      records.set(id,{state:'成功',time:Date.now(),ms:Date.now()-start})
      console.log('已生成 _site/'+id)
    } catch (e) {
      const message=(e.stderr || e.message).slice(0,1200)
      records.set(id,{state:'失败',time:Date.now(),error:message})
      console.error(id,message)
      throw Error(message)
    }
  })
  queue=job.catch(()=>{})
  waiting.set(id,job)
  return job
}

export async function publish(target='preview',archivePath) {
  const ids=siteFolders(tree()).map(node=>node.siteId)
  if (target!=='preview' && target!=='all' && !ids.includes(target)) invalid('未启用该网站')
  if (archivePath && target==='all') invalid('请选择一个网站下载')
  const jobs=target==='all' ? ids : [target]
  const builds=jobs.map(enqueue)
  if (archivePath) {
    // Keep the output directory stable until the archive is complete.
    const archive=queue.then(async ()=>{
      await builds[0]
      await packSite(target,archivePath)
    })
    queue=archive.catch(()=>{})
    return archive
  }
  const results=await Promise.allSettled(builds)
  const failed=results.find(r=>r.status==='rejected')
  if (failed) invalid(failed.reason.message)
}

async function packSite(target,archivePath) {
  const root='_site/'+target+'/'
  const files=[]
  async function collect(prefix) {
    for (const entry of await readdir(root+prefix,{withFileTypes:true})) {
      const path=prefix+entry.name
      if (entry.isDirectory()) await collect(path+'/')
      else if (entry.isFile()) files.push(path)
    }
  }
  await collect('')
  const zip=new ZipFile()
  zip.on('error',error=>zip.outputStream.destroy(error))
  for (const path of files) zip.addFile(root+path,path)
  zip.end()
  await pipeline(zip.outputStream,createWriteStream(archivePath,{flags:'wx'}))
}

function flush() {
  const paths=[...changes]
  changes.clear()
  const root=tree()
  const config=readConfig()
  const targets=[{id:'preview',node:root},...siteFolders(root).map(node=>({id:node.siteId,node}))]
  for (const key of snapshots.keys()) if (!targets.some(t=>t.id===key)) snapshots.delete(key)
  for (const {id,node} of targets) {
    try {
      const preview=id==='preview'
      const options=preview ? previewOptions(config.preview) : siteConfig(id)
      const previous=snapshots.get(id)
      const state=JSON.stringify([node,options.watch,options.theme,preview ? config.i18n : null])
      snapshots.set(id,state)
      if (!options.watch) continue
      const dir=preview?'docs':'docs/'+node.id
      const affected=paths.some(path=>{
        if (path==='tree.json'||path==='config.json') return false
        if (path.startsWith('sites/')) return path.startsWith('sites/'+id+'/')
        if (path==='docs'||path.startsWith('docs/')) return path===dir || path.startsWith(dir+'/')
        if (path.startsWith('templates/_includes/')) {
          const folder=path.split('/')[2]
          return ['common','layouts',options.theme].includes(folder)
        }
        return true
      })
      if (previous!==state || affected) enqueue(id)
    } catch (e) {
      records.set(id,{state:'失败',error:e.message})
      console.error(id,e.message)
    }
  }
}

export function schedule(path) {
  changes.add(path.replaceAll('\\','/'))
  clearTimeout(timer)
  timer=setTimeout(()=>{
    try { flush() } catch (e) { console.error('监听构建失败',e.message) }
  },300)
}

export function watchSite() {
  mkdirSync('sites',{recursive:true})
  for (const path of ['tree.json','config.json']) watchFile(path,{interval:350},()=>schedule(path))
  const watcher=watch(['docs','sites','templates','web/article.css','web/highlight.js','eleventy.config.js','render.js','i18n.js'],{
    ignoreInitial:true,followSymlinks:false,usePolling:process.platform==='win32',interval:350,
    ignored:path=>path.endsWith('.tmp')||path.endsWith('~')
  })
  watcher.on('error',e=>console.error('监听失败',e.message))
  watcher.on('ready',()=>schedule('*'))
  watcher.on('all',(_,path)=>schedule(path))
}
