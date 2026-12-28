import { settings, sourceLocale, readConfig } from './i18n.js'
import { siteFolders, siteConfig, previewOptions } from './sites.js'
import MarkdownIt from 'markdown-it'
import { parse } from 'yaml'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tree, documentPath, imageDirectory } from './library.js'

const md = new MarkdownIt({html:true})
const escape = md.utils.escapeHtml
const css = readFileSync('web/article.css', 'utf8')

const image = md.renderer.rules.image
function inlineLocalImages(html, id) {
  return html.replace(/(<img\b[^>]*\bsrc=["'])([^"']+)(["'][^>]*>)/gi, (tag, before, src, after) => {
    const match = /^(?:(?:\.\/)?images|(?:\.\.\/)*assets)\/([a-f0-9]{64}\.(png|jpeg|webp|gif))$/i.exec(src)
    if (!match) return tag
    try {
      const dir = src.includes('assets/') ? 'docs/assets' : imageDirectory(id)
      const path = join(dir, match[1])
      if (!lstatSync(dir).isDirectory() || !lstatSync(path).isFile()) return tag
      const bytes = readFileSync(path)
      return before + 'data:image/' + match[2].toLowerCase() + ';base64,' + bytes.toString('base64') + after
    } catch { return tag }
  })
}

function renderHtmlImage(tokens, i, options, env) {
  return inlineLocalImages(tokens[i].content, env.id)
}
md.renderer.rules.html_inline = renderHtmlImage
md.renderer.rules.html_block = renderHtmlImage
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
  return {
    id, title, layout,
    description: typeof meta?.description === 'string' ? meta.description.trim() : '',
    tags: Array.isArray(meta?.tags) ? meta.tags.filter(tag => typeof tag === 'string').map(tag => tag.trim()).filter(Boolean) : [],
    body: md.render(source, {id})
  }
}

// Index only rendered article text. Never copy image data or navigation markup.
function indexSections(page, entries) {
  const plain = html => md.utils.unescapeAll(html.replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim()
  const url = page.id + '.html'
  let section = {title:page.title,heading:page.title,url}
  let start = 0
  const used = new Set()
  function emit(end) {
    const text = plain(page.body.slice(start,end))
    if (text || section.url !== url || end === page.body.length)
      entries.push({...section,text})
  }
  const body = page.body.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g,(tag,level,html,offset) => {
    emit(offset)
    const heading = plain(html) || page.title
    const base = 'search-' + (heading.toLowerCase().replace(/[^\p{L}\p{N}_-]+/gu,'-') || 'section')
    let id = base, suffix = 2
    while (used.has(id)) id = base + '-' + suffix++
    used.add(id)
    section = {title:page.title,heading,url:url+'#'+encodeURIComponent(id)}
    start = offset + tag.length
    return '<h'+level+' id="'+id+'">'+html+'</h'+level+'>'
  })
  emit(page.body.length)
  page.body = body
}

export function pages() {
  const global = readConfig()
  const target = process.env.AJ_DOCS_TARGET || 'preview'
  const library = tree({sync:process.env.AJ_DOCS_READONLY_INDEX !== '1'})
  const root = target === 'preview' ? library : siteFolders(library).find(node=>node.siteId===target)
  if (!root) throw Error('未启用独立网站 ' + target)
  const site = root.id ? siteConfig(target) : {
    ...previewOptions(global.preview), name:'AJ Docs', primaryColor:'#1d63c5', navigation:[], description:{}
  }
  const config = settings(site.i18n || global.i18n)
  const themePath='templates/_includes/'+site.theme
  const layout=site.theme+'/layout.njk'
  const languages = config.locales.filter(l => config.enabled || l.code === sourceLocale)
    .map(l => ({...l, dir:l.code === config.defaultLocale ? '' : l.code + '/'}))
  const articles = []
  const editions = {}
  const versions = new Map()
  for (const {code,dir} of languages) {
    if (dir && root.children.some(n => n.kind === 'folder' && n.title.toLowerCase() === code.toLowerCase()))
      throw Error('多语言网址与根目录冲突，请重命名 docs/' + code)
    const t = JSON.parse(readFileSync('templates/_includes/common/locales/' + code + '.json','utf8'))
    const visible = []
    const entries = []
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
    const home={id:'index',title:t.catalog,layout,folders:[]}
    add(home)
    function item(node, folders) {
      const title = node.titles?.[code]
      if (node.kind === 'folder') {
        const label = title || node.title
        const children = node.children.map(child => item(child, [...folders,label])).filter(Boolean)
        if (children.length) return {id:node.id, title:label, children, href:children[0].href}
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
      page.id = root.id ? node.id.slice(root.id.length+1) : node.id
      if (page.layout === 'layouts/default.njk') page.layout=layout
      if (title) page.title = title
      page.description = [site.description[code], page.description].filter(Boolean).join(' ')
      page.keywords = [site.keywords?.[code], ...(Array.isArray(page.tags) ? page.tags : [])]
        .filter(Boolean).join(', ')
      page.folders = folders
      if (missing) {
        page.notice = config.fallback === 'notice' ? t.pending : t.fallback
        page.contentLocale = sourceLocale
        if (config.fallback === 'notice') page.body = ''
      }
      add(page)
      if (node.isHidden) return
      if (site.id) indexSections(page,entries)
      const link = {title:page.title,href:page.id + '.html',id:page.id}
      visible.push(link)
      return link
    }
    const navigation = root.children.map(node => item(node,[])).filter(Boolean)
    visible.forEach(({id},i) => {
      byId.get(id).previous = visible[i-1]
      byId.get(id).next = visible[i+1]
    })
    const landing = byId.get(site.homepage)
    if (landing) {
      // 首页位于语言根目录，重新定位子目录文档里的相对链接。
      const folder=landing.id.slice(0,landing.id.lastIndexOf('/')+1)
      const body=folder ? landing.body.replace(/(<(?:a href|img src)=")(?![a-z][a-z0-9+.-]*:|[/#?]|")/gi,
        (_,attr)=>attr+folder) : landing.body
      Object.assign(home,{homeArticle:true,body,title:landing.title,
        notice:landing.notice,contentLocale:landing.contentLocale,next:landing.next})
    }
    const links=site.navigation.flatMap(link=>{
      const external=link.type==='external'
      const id=link.type==='home' ? 'index' : link.target
      if (!external && !byId.has(id)) return []
      const label=link.title[code] || (external ? new URL(link.url).host : id==='index' ? t.home : byId.get(id).title)
      return [{id,external,href:external ? link.url : id+'.html',title:label,newWindow:link.newWindow}]
    })
    editions[code] = {navigation,visible,t,links,entries,description:site.description[code]}
  }
  for (const page of articles) {
    page.languages = versions.get(page.id).map(link => ({
      ...link, name:languages.find(l => l.code === link.code).name
    }))
  }
  let themeCSS=''
  try { themeCSS=readFileSync(themePath+'/style.css','utf8') }
  catch (e) { if (e.code !== 'ENOENT') throw e }
  const searchCSS = site.id ? readFileSync('templates/_includes/common/search.css','utf8') : ''
  return { articles, editions, site, css:[css,readFileSync('templates/_includes/common/site.css','utf8'),searchCSS,themeCSS].join('\n') }
}

export function layout(doc,locale=sourceLocale) {
  return `<!doctype html><html lang="${locale}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(doc.title)}</title><style>${css}</style>
<script>${readFileSync('web/highlight.js','utf8')}</script>
<script async src="https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/highlight.min.js"></script>
<main style="max-width:800px;margin:4vh auto;padding:16px" class="article">${doc.body}</main></html>`
}
