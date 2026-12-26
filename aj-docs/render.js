import { settings, sourceLocale, readConfig } from './i18n.js'
import MarkdownIt from 'markdown-it'
import { parse } from 'yaml'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tree, documentPath, imageDirectory } from './library.js'

const md = new MarkdownIt({html:false})
const escape = md.utils.escapeHtml
const css = readFileSync('web/article.css', 'utf8')

const image = md.renderer.rules.image
md.renderer.rules.image = (tokens, i, options, env, renderer) => {
  const token = tokens[i]
  const src = token.attrGet('src')
  const match = /^(?:(?:\.\/)?images|(?:\.\.\/)*assets)\/([a-f0-9]{64}\.(png|jpeg|webp|gif))$/.exec(src)
  if (match) {
    try {
      const dir = src.includes('assets/') ? 'docs/assets' : imageDirectory(env.id)
      const path = join(dir, match[1])
      if (!lstatSync(dir).isDirectory() || !lstatSync(path).isFile()) throw Error('无效图片路径')
      const bytes = readFileSync(path)
      token.attrSet('src', 'data:image/' + match[2] + ';base64,' + bytes.toString('base64'))
    } catch { return '<em>图片缺失 ' + escape(src) + '</em>' }
  }
  return image(tokens, i, options, env, renderer)
}

export function article(id, source) {
  const header = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?\n)?---[ \t]*(?:\r?\n|$)/.exec(source)
  let meta
  if (header) {
    try { meta = parse(header[1] || '', {schema:'failsafe', maxAliasCount:0}) }
    catch (e) {
      throw Object.assign(Error(id + ' 的 YAML 格式错误：' + e.message), {code:'INVALID_PATH'})
    }
    source = source.slice(header[0].length)
  }
  const title = (typeof meta?.title === 'string' && meta.title.trim()) ||
    source.match(/^#\s+(.+)$/m)?.[1].trim() || id.split('/').pop()
  const layout = meta?.layout ?? 'layouts/default.njk'
  if (typeof layout !== 'string' || !/^layouts\/[\p{L}\p{N}_-]+\.njk$/u.test(layout))
    throw Object.assign(Error(id + ' 的 layout 应为 layouts/模板名.njk'), {code:'INVALID_PATH'})
  return { id, title, layout, body: md.render(source, {id}) }
}

export function pages() {
  const config = settings(readConfig().i18n)
  const languages = config.locales.filter(l => config.enabled || l.code === sourceLocale)
    .map(l => ({...l, dir:l.code === config.defaultLocale ? '' : l.code + '/'}))
  const root = tree({sync:process.env.AJ_DOCS_READONLY_INDEX !== '1'})
  const articles = []
  const editions = {}
  const versions = new Map()
  for (const {code,dir} of languages) {
    if (dir && root.children.some(n => n.kind === 'folder' && n.title.toLowerCase() === code.toLowerCase()))
      throw Error('多语言网址与根目录冲突，请重命名 docs/' + code)
    const t = JSON.parse(readFileSync('templates/locales/' + code + '.json','utf8'))
    const visible = []
    const byId = new Map()
    function add(page) {
      page.locale = code
      page.path = dir + page.id
      page.prefix = '../'.repeat(page.id.split('/').length - 1) || './'
      page.assets = '../'.repeat(page.path.split('/').length - 1) || './'
      articles.push(page)
      byId.set(page.id,page)
      if (!versions.has(page.id)) versions.set(page.id,[])
      versions.get(page.id).push({code, href:page.path + '.html'})
    }
    add({id:'index', title:t.catalog, layout:'layouts/default.njk', folders:[]})
    function item(node, folders) {
      const title = node.titles?.[code]
      if (node.kind === 'folder') {
        const label = title || node.title
        const children = node.children.map(child => item(child, [...folders,label])).filter(Boolean)
        if (children.length) return {title:label, children, href:children[0].href}
        return
      }
      let source, missing = false
      try { source = readFileSync(documentPath(node.id,code),'utf8') }
      catch (e) {
        if (e.code !== 'ENOENT' || code === sourceLocale) throw e
        if (config.fallback === 'hide') return
        missing = true
        source = readFileSync(documentPath(node.id),'utf8')
      }
      const page = article(node.id, source)
      if (title) page.title = title
      page.folders = folders
      if (missing) {
        page.notice = config.fallback === 'notice' ? t.pending : t.fallback
        page.contentLocale = sourceLocale
        if (config.fallback === 'notice') page.body = ''
      }
      add(page)
      if (node.isHidden) return
      const link = {title:page.title,href:node.id + '.html',id:node.id}
      visible.push(link)
      return link
    }
    const navigation = root.children.map(node => item(node,[])).filter(Boolean)
    visible.forEach(({id},i) => {
      byId.get(id).previous = visible[i-1]
      byId.get(id).next = visible[i+1]
    })
    editions[code] = {navigation,visible,t}
  }
  for (const page of articles) {
    page.languages = versions.get(page.id).map(link => ({
      ...link, name:languages.find(l => l.code === link.code).name
    }))
  }
  return { articles, editions, css:css + '\n' + readFileSync('templates/site.css','utf8') }
}

export function layout(doc,locale=sourceLocale) {
  return `<!doctype html><html lang="${locale}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(doc.title)}</title><style>${css}</style>
<script>${readFileSync('web/highlight.js','utf8')}</script>
<script async src="https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/highlight.min.js"></script>
<main style="max-width:800px;margin:4vh auto;padding:16px" class="article">${doc.body}</main></html>`
}
