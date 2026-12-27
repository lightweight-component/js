import Eleventy from '@11ty/eleventy'
import { mkdtemp, rename, rm, mkdir, lstat } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { execFileSync } from 'node:child_process'
import { tree } from './library.js'
import { siteFolders, validSite } from './sites.js'

async function renameDirectory(from, to) {
  for (let attempt=0; ; attempt++) {
    try { return await rename(from, to) }
    catch (e) {
      if (attempt >= 5 || !['EPERM','EBUSY','EACCES'].includes(e.code)) throw e
      await delay(50 * (attempt+1))
    }
  }
}

async function publish(id) {
  if (id !== 'preview' && !validSite(id)) throw Error('无效的网站标识')
  process.env.AJ_DOCS_TARGET=id
  const temp=await mkdtemp('.build-')
  const output='_site/'+id
  try {
    await new Eleventy('templates',temp+'/site').write()
    await mkdir('_site',{recursive:true})
    if (!(await lstat('_site')).isDirectory()) throw Error('输出根目录不能是链接')
    const existing=await lstat(output).catch(e=>{ if(e.code!=='ENOENT') throw e })
    if (existing && !existing.isDirectory()) throw Error('输出目录无效')
    if (existing) await renameDirectory(output,temp+'/previous')
    try { await renameDirectory(temp+'/site',output) }
    catch (error) {
      if (existing) await renameDirectory(temp+'/previous',output)
      throw error
    }
  } catch (e) {
    console.error('构建失败，保留工作目录',temp)
    throw e
  }
  await rm(temp,{recursive:true,force:true,maxRetries:5})
}

const args=process.argv.slice(2)
if (args.length===2 && args[0]==='--site') await publish(args[1])
else if (args.length===1 && args[0]==='--preview') await publish('preview')
else if (!args.length && process.env.AJ_DOCS_READONLY_INDEX) await publish('preview')
else if (!args.length || (args.length===1 && args[0]==='--sites')) {
  const targets=siteFolders(tree()).map(node=>node.siteId)
  if (!args.length) targets.unshift('preview')
  for (const id of targets) {
    try { execFileSync(process.execPath,['build.js','--site',id],{stdio:'inherit'}) }
    catch { process.exitCode=1 }
  }
} else throw Error('使用 --preview、--sites 或 --site <网站标识>')
