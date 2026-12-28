import { createServer } from 'node:http'
import { once } from 'node:events'
import { compile } from '@vue/compiler-dom'
import { lstat, mkdtemp, readFile, writeFile, rename, rm, unlink } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { tmpdir } from 'node:os'
import { pipeline } from 'node:stream/promises'
import { join } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { watchSite, publish, schedule, status } from './publish.js'
import { brandFile, brandType, themes, previewOptions, siteConfig, siteFolders, validSite } from './sites.js'
import { article, layout } from './render.js'
import { settings, language, locales, sourceLocale, readConfig } from './i18n.js'
import { prepareImage } from './images.js'
import { changeNode, documentPath, imageDirectory, list, reorder, tree, updateProperties, validId } from './library.js'

const startPort = Number(process.env.PORT || 8080)
let host
const files = new Map([['/', 'index.html'], ['/editor.js','editor.js'],
  ['/theme.js','theme.js'], ['/highlight.js','highlight.js'],
  ['/style.css','style.css'], ['/article.css','article.css']])
const templates = new Map([['/editor-template.js','editor.html']])
for (const name of ['runtime','api','paths','use-document','use-library','use-options','use-publishing']) {
  files.set('/'+name+'.js',name+'.js')
}
for (const name of ['build-menu','document-tree','properties-drawer']) {
  const base='components/'+name
  files.set('/'+base+'.js',base+'.js')
  templates.set('/'+base+'-template.js',base+'.html')
}
const types = { html:'text/html', css:'text/css', js:'text/javascript' }
async function replaceFile(name, data) {
  const tmp = name + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(tmp, data)
    await rename(tmp, name)
  } finally { await unlink(tmp).catch(() => {}) }
}

async function options(update) {
  const config = readConfig()
  if (update) {
    if (update.image) config.image = {...config.image, convertToWebp:update.image.convertToWebp}
    if (update.preview) config.preview=previewOptions(update.preview)
    if (update.i18n) config.i18n = settings(update.i18n)
    await replaceFile('config.json', JSON.stringify(config,null,2) + '\n')
    schedule('config.json')
  }
  return { image:{convertToWebp:config.image?.convertToWebp !== false}, i18n:settings(config.i18n), preview:previewOptions(config.preview),themes:themes() }
}

const server = createServer(async (req,res) => {
  function send(value, type='text/plain', code=200) {
    res.writeHead(code, {'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type, 'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff', 'Content-Security-Policy':[
        "default-src 'self'", "img-src data: https: http:", "frame-ancestors 'none'",
        "script-src 'self' https://unpkg.com/vue@3.5.22/ https://unpkg.com/view-ui-plus@1.3.24/ https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/",
        "style-src 'self' 'unsafe-inline' https://unpkg.com/view-ui-plus@1.3.24/ https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/",
        "font-src 'self' https://unpkg.com/view-ui-plus@1.3.24/"
      ].join('; ')})
    res.end(value)
  }
  const fail = (message, code=400) => send(message,'text/plain',code)
  try {
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host))
      return fail('仅允许本地访问',403)
    const url = new URL(req.url, 'http://' + host)
    const path = decodeURIComponent(url.pathname)
    const id = url.searchParams.get('id') || ''
    const locale = language(url.searchParams.get('locale') ?? sourceLocale).code
    if (req.method === 'GET') {
      if (templates.has(path)) {
        const filename = 'web/'+templates.get(path)
        const template = await readFile(filename, 'utf8')
        const { code } = compile(template, { prefixIdentifiers:true, filename })
        return send(`export default (() => {\n${code}\n})()`, types.js)
      }
      const file = files.get(path)
      if (file) return send(await readFile('web/' + file), types[file.split('.').pop()])
      if (path === '/api/list') return send(JSON.stringify(list()),'application/json')
      if (path === '/api/options') return send(JSON.stringify(await options()),'application/json')
      if (path === '/api/tree') return send(JSON.stringify(tree()),'application/json')
      if (path === '/api/doc') return send(await readFile(documentPath(id, locale)))
      if (path === '/api/status') return send(JSON.stringify(status()),'application/json')
      if (path === '/api/site') return send(JSON.stringify(siteConfig(id)),'application/json')
      if (path === '/api/brand') {
        const asset=url.searchParams.get('asset')
        return send(await readFile(brandFile(id,asset)),brandType(asset))
      }
      const match=/^\/(?:site|sites\/([a-z0-9_-]+))(\/.*)?$/.exec(path)
      if (match) {
        const key=match[1] || 'preview'
        if (match[1] && (!validSite(key) || !siteFolders(tree({sync:false})).some(n=>n.siteId===key)))
          return fail('未启用该网站',404)
        if (!match[2]) { res.writeHead(302,{Location:path+'/'}); return res.end() }
        const asset=match[2].slice(1) || 'index.html'
        const file='_site/'+key+'/'+asset
        if (match[1] && brandType(asset)) return send(await readFile(file),brandType(asset))
        if (match[1] && (asset==='search.js' || locales.some(l=>asset==='search/'+l.code+'.js')))
          return send(await readFile(file),types.js)
        if (['site.js','highlight.js','navigation.js'].includes(asset)) return send(await readFile(file),types.js)
        if (/^fonts\/daxot\/DaxWeb(?:-Bold)?\.woff2$/.test(asset))
          return send(await readFile(file),'font/woff2')
        const page=asset.slice(0,-5)
        if (asset.endsWith('.html') && (page==='index'||validId(page)||locales.some(l=>page===l.code+'/index')))
          return send(await readFile(file),types.html)
      }
      return fail('未找到页面',404)
    }
    if (req.method !== 'POST' || req.headers['x-aj-docs'] !== '1') return fail('请求无效',403)
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > 10*1024*1024) return fail('文件不能超过 10 MB',413)
      chunks.push(chunk)
    }
    const data = Buffer.concat(chunks)
    if (path === '/api/tree' || path === '/api/properties' || path === '/api/options') {
      let payload
      try { payload = JSON.parse(data.toString()) }
      catch { return fail('请求 JSON 格式错误') }
      if (path === '/api/options') {
        if (!payload?.image && !payload?.i18n && !payload?.preview) return fail('缺少选项')
        if (payload.image && typeof payload.image.convertToWebp !== 'boolean') return fail('WebP 选项必须为布尔值')
        if (payload.i18n && (typeof payload.i18n.enabled !== 'boolean' || !payload.i18n.defaultLocale || !payload.i18n.fallback))
          return fail('多语言选项不完整')
        return send(JSON.stringify(await options(payload)), 'application/json')
      }
      const update = path === '/api/tree' ? reorder : updateProperties
      return send(JSON.stringify(update(id, payload)), 'application/json')
    }
    if (path === '/api/folder' || (path === '/api/doc' && url.searchParams.has('action'))) {
      const action = url.searchParams.get('action')
      if (action === 'delete' && (!id || data.toString() !== id)) return fail('请确认删除目标')
      changeNode(path === '/api/doc' ? 'doc' : 'folder', action, id, data.toString())
      return send('已更新')
    }
    if (path === '/api/upload') {
      const { image } = await options()
      const result = await prepareImage(data, image.convertToWebp)
      if (!result) return fail('仅支持 PNG、JPEG、WebP 或 GIF')
      const { bytes, ext } = result
      const filename = createHash('sha256').update(bytes).digest('hex') + '.' + ext
      const path = join(imageDirectory(id, true), filename)
      try {
        await writeFile(path, bytes, {flag:'wx'})
      } catch (e) {
        if (e.code !== 'EEXIST') throw e
        if (!(await lstat(path)).isFile() || !(await readFile(path)).equals(bytes))
          return fail('已有同名文件，未覆盖', 409)
      }
      return send('images/' + filename)
    }
    if (path === '/api/zip') {
      const dir=await mkdtemp(join(tmpdir(),'aj-docs-'))
      try {
        const file=join(dir,'site.zip')
        await publish(id || 'preview',file)
        if (res.destroyed) return
        res.writeHead(200,{
          'Content-Type':'application/zip',
          'Content-Disposition':'attachment; filename="'+(id || 'preview')+'.zip"',
          'Content-Length':(await lstat(file)).size,
          'Cache-Control':'no-store'
        })
        await pipeline(createReadStream(file),res)
      } finally {
        await rm(dir,{recursive:true,force:true,maxRetries:3})
      }
      return
    }
    if (path === '/api/build') {
      const target=id || 'preview'
      await publish(target)
      return send(target==='preview' ? '/site/index.html' : target==='all' ? '已构建所有独立网站' : '/sites/'+target+'/')
    }
    if (!validId(id)) return fail('文件名限 1–80 个文字、数字、下划线或短横线，不能使用 index 或系统保留名')
    if (path === '/api/doc') {
      const create = url.searchParams.has('create')
      const name = documentPath(id, locale)
      if (locale !== sourceLocale) await lstat(documentPath(id))
      if (!create && locale !== sourceLocale) await lstat(name)
      if (create) {
        await writeFile(name,data,{flag:'wx'})
        tree()
      } else await replaceFile(name,data)
      return send('已保存')
    }
    if (path === '/api/preview') return send(article(id,data.toString()).body)
    if (path === '/api/export') return send(layout(article(id,data.toString()),locale),types.html)
    fail('未找到接口',404)
  } catch (e) {
    if (res.headersSent || res.destroyed) return res.destroy()
    if (e.code === 'INVALID_PATH') return fail(e.message)
    if (e.code === 'EEXIST') return fail('同名文件或目录已存在',409)
    if (e.code === 'ENOENT') return fail('文件不存在',404)
    console.error(e)
    fail('操作失败，请查看终端日志',500)
  }
})

for (let port = startPort; ; port++) {
  try {
    server.listen(port, '127.0.0.1')
    await once(server, 'listening')
    break
  } catch (error) {
    if (error.code !== 'EADDRINUSE' || port >= 65535) throw error
    console.warn(`端口 ${port} 已占用，尝试 ${port + 1}`)
  }
}
host = '127.0.0.1:' + server.address().port
console.log('AJ Docs http://' + host)
watchSite()
