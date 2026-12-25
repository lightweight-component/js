import { createServer } from 'node:http'
import { once } from 'node:events'
import { compile } from '@vue/compiler-dom'
import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { article, layout } from './render.js'
import { changeNode, documentPath, list, reorder, tree, updateProperties, validId } from './library.js'

const startPort = Number(process.env.PORT || 8080)
let host
const files = new Map([['/', 'index.html'], ['/editor.js','editor.js'],
  ['/theme.js','theme.js'],
  ['/style.css','style.css'], ['/article.css','article.css']])
const types = { html:'text/html', css:'text/css', js:'text/javascript' }
let publishing = false

async function save(id, data, create) {
  const name = documentPath(id)
  if (create) return writeFile(name, data, { flag: 'wx' })
  const tmp = name + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(tmp, data)
    await rename(tmp, name)
  } finally { await unlink(tmp).catch(() => {}) }
}

function format(b) {
  if (b.subarray(0,8).toString('hex') === '89504e470d0a1a0a') return 'png'
  if (b.subarray(0,3).toString('hex') === 'ffd8ff') return 'jpeg'
  if (/^GIF8[79]a/.test(b.toString('latin1',0,6))) return 'gif'
  if (b.toString('latin1',0,4) === 'RIFF' && b.toString('latin1',8,12) === 'WEBP') return 'webp'
}

const server = createServer(async (req,res) => {
  function send(value, type='text/plain', code=200) {
    res.writeHead(code, {'Content-Type': type + '; charset=utf-8', 'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff', 'Content-Security-Policy':[
        "default-src 'self'", "img-src data: https: http:", "frame-ancestors 'none'",
        "script-src 'self' https://unpkg.com/vue@3.5.22/ https://unpkg.com/view-ui-plus@1.3.24/",
        "style-src 'self' 'unsafe-inline' https://unpkg.com/view-ui-plus@1.3.24/",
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
    if (req.method === 'GET') {
      if (path === '/editor-template.js') {
        const template = await readFile('web/editor.html', 'utf8')
        const { code } = compile(template, { prefixIdentifiers:true, filename:'web/editor.html' })
        return send(`export default (() => {\n${code}\n})()`, types.js)
      }
      const file = files.get(path)
      if (file) return send(await readFile('web/' + file), types[file.split('.').pop()])
      if (path === '/api/list') return send(JSON.stringify(list()),'application/json')
      if (path === '/api/tree') return send(JSON.stringify(tree()),'application/json')
      if (path === '/api/doc') return send(await readFile(documentPath(id)))
      const site = /^\/site\/(.+)\.html$/.exec(path)
      if (site && (site[1] === 'index' || validId(site[1])))
        return send(await readFile('_site/' + site[1] + '.html'), types.html)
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
    if (path === '/api/tree' || path === '/api/properties') {
      let payload
      try { payload = JSON.parse(data.toString()) }
      catch { return fail('请求 JSON 格式错误') }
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
      const ext = format(data)
      if (!ext) return fail('仅支持 PNG、JPEG、WebP 或 GIF')
      const file = 'assets/' + createHash('sha256').update(data).digest('hex') + '.' + ext
      await mkdir('docs/assets', {recursive:true})
      await writeFile('docs/' + file, data)
      return send(file)
    }
    if (path === '/api/build') {
      if (publishing) return fail('正在构建',409)
      publishing = true
      try { await promisify(execFile)(process.execPath,['build.js']) }
      finally { publishing = false }
      return send('/site/index.html')
    }
    if (!validId(id)) return fail('文件名限 1–80 个文字、数字、下划线或短横线，不能使用 index 或系统保留名')
    if (path === '/api/doc') {
      const create = url.searchParams.has('create')
      await save(id,data,create)
      if (create) tree()
      return send('已保存')
    }
    if (path === '/api/preview') return send(article(id,data.toString()).body)
    if (path === '/api/export') return send(layout(article(id,data.toString())),types.html)
    fail('未找到接口',404)
  } catch (e) {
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
