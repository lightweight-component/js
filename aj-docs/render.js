import MarkdownIt from 'markdown-it'
import { readFileSync } from 'node:fs'
import { tree, documentPath } from './library.js'

const md = new MarkdownIt({ html: false })
const escape = md.utils.escapeHtml
const css = readFileSync('web/article.css', 'utf8')

const image = md.renderer.rules.image
md.renderer.rules.image = (tokens, i, ...rest) => {
  const token = tokens[i]
  const src = token.attrGet('src')
  const asset = src.replace(/^(?:\.\.\/)+/, '')
  const match = /^assets\/[a-f0-9]{64}\.(png|jpeg|webp|gif)$/.exec(asset)
  if (match) {
    try {
      const bytes = readFileSync('docs/' + asset)
      token.attrSet('src', 'data:image/' + match[1] + ';base64,' + bytes.toString('base64'))
    } catch { return '<em>图片缺失 ' + escape(src) + '</em>' }
  }
  return image(tokens, i, ...rest)
}

export function article(id, source) {
  const title = source.match(/^#\s+(.+)$/m)?.[1].trim() || id
  return { id, title, body: md.render(source) }
}

export function pages() {
  const articles = []
  function item(node) {
    if (node.kind === 'folder') {
      const children = node.children.map(item).join('')
      return children ? '<li><strong>' + escape(node.title) + '</strong><ul>' + children + '</ul></li>' : ''
    }
    const page = article(node.id, readFileSync(documentPath(node.id), 'utf8'))
    articles.push(page)
    // Hidden pages still participate in Eleventy pagination.
    if (node.isHidden) return ''
    return '<li><a href="./' + node.id + '.html">' + escape(page.title) + '</a></li>'
  }
  const body = '<h1>文档目录</h1><ul>' + tree().children.map(item).join('') + '</ul>'
  return [{ id: 'index', title: '文档目录', body }, ...articles]
}

export function layout(doc, documents) {
  const home = doc.id === 'index'
  const body = doc.body
  const prefix = '../'.repeat(doc.id.split('/').length - 1) || './'
  const back = documents && !home ? '<a href="' + prefix + 'index.html">← 文档目录</a>' : ''
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(doc.title)}</title><style>${css}</style>
<main style="max-width:800px;margin:4vh auto;padding:16px" class="article">${back}${body}</main></html>`
}
