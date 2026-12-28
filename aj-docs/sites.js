import { readFileSync, writeFileSync, lstatSync, readdirSync, mkdirSync, renameSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { settings, readConfig } from './i18n.js'

export function invalid(message) {
  throw Object.assign(Error(message), {code:'INVALID_PATH'})
}

export function validSite(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(id) &&
    !/^(preview|all|index|con|prn|aux|nul|com\d|lpt\d)$/.test(id)
}

export function themes() {
  const base = 'templates/_includes'
  return readdirSync(base,{withFileTypes:true}).flatMap(entry => {
    const id = entry.name
    if (!entry.isDirectory() || !validSite(id)) return []
    const dir = base + '/' + id
    if (!lstatSync(dir+'/theme.json',{throwIfNoEntry:false})?.isFile()) return []
    if (!lstatSync(dir+'/layout.njk',{throwIfNoEntry:false})?.isFile()) return []
    const {name} = JSON.parse(readFileSync(dir+'/theme.json','utf8'))
    return [{id, name:name || id}]
  })
}

export function previewOptions(value = {}) {
  const {theme='default',watch=true} = value
  if (!themes().some(t => t.id === theme) || typeof watch !== 'boolean') invalid('网站模板或监听设置无效')
  return {theme,watch}
}

export function siteFolders(root) {
  const folders = []
  const ids = new Set()
  function visit(node, parent) {
    if (node.kind !== 'folder') return
    if (node.siteId) {
      if (!validSite(node.siteId) || ids.has(node.siteId)) invalid('网站标识无效或重复')
      ids.add(node.siteId)
    }
    if (node.isSite) {
      if (parent || !node.id || !node.siteId) invalid('独立网站不能嵌套')
      folders.push(node)
    }
    node.children.forEach(child => visit(child, parent || node.isSite))
  }
  visit(root,false)
  return folders
}

function configPath(id) {
  if (!validSite(id)) invalid('网站标识使用小写英文、数字、短横线和下划线，最长 64 位')
  const folder='sites/'+id
  for (const dir of ['sites',folder]) {
    const stat=lstatSync(dir,{throwIfNoEntry:false})
    if (stat && !stat.isDirectory()) invalid('网站配置目录无效')
  }
  const file=folder+'/site.json'
  const stat=lstatSync(file,{throwIfNoEntry:false})
  if (stat && !stat.isFile()) invalid('网站配置必须是普通文件')
  return file
}

function text(value, max=180) {
  if (value == null) return ''
  if (typeof value !== 'string' || value.length > max) invalid('请检查网站文字长度')
  return value.trim()
}

function url(value) {
  const str=text(value,2048)
  if (str && (!/^https?:\/\//i.test(str) || !URL.canParse(str))) invalid('请填写完整的 HTTP 或 HTTPS 地址')
  return str
}

const brandTypes={png:'image/png',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',ico:'image/x-icon'}
const brandKeys=['logo','favicon']

export function brandType(path) {
  const match=/^assets\/(?:logo|favicon)\.(png|jpeg|gif|webp|ico)$/.exec(path)
  return match && brandTypes[match[1]]
}

export function brandFile(id,path) {
  configPath(id)
  if (!brandType(path)) invalid('品牌图片路径无效')
  const dir='sites/'+id+'/assets'
  const file='sites/'+id+'/'+path
  if (!lstatSync(dir,{throwIfNoEntry:false})?.isDirectory() ||
      !lstatSync(file,{throwIfNoEntry:false})?.isFile()) invalid('品牌图片不存在或不是普通文件')
  return file
}

function picture(key,value) {
  if (!value) return ''
  if (typeof value==='string' && value.startsWith('assets/'+key+'.') && brandType(value)) return value
  if (typeof value !== 'string' || value.length > 1500000 ||
      !/^data:image\/(?:png|jpeg|webp|gif|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/]+=*$/.test(value))
    invalid('请使用 1 MB 以内的 PNG、JPEG、WebP、GIF 或 ICO 图片')
  return value
}

function titles(value) {
  return {'zh-CN':text(value?.['zh-CN']), en:text(value?.en)}
}

export function normalizeSite(id, data={}) {
  const primaryColor=data.primaryColor || '#1d63c5'
  if (!/^#[a-f0-9]{6}$/i.test(primaryColor)) invalid('主题色无效')
  const homepage=text(data.homepage,1024)
  if (!Array.isArray(data.navigation ?? [])) invalid('导航配置无效')
  const navigation=(data.navigation || []).map(item => {
    if (!['doc','home','external'].includes(item.type)) invalid('导航类型无效')
    const link={type:item.type,title:titles(item.title),newWindow:item.newWindow===true}
    if (item.type==='external') {
      link.url=url(item.url)
      if (!link.url) invalid('请填写外部链接')
    }
    if (item.type==='doc') {
      link.target=text(item.target,1024)
      if (!link.target) invalid('请选择导航文档')
    }
    return link
  })
  const base=url(data.url).replace(/\/+$/,'')
  if (/[?#]/.test(base)) invalid('网站地址不能包含查询参数或锚点')
  const keywords=value=>{
    if (value == null) return []
    if (!Array.isArray(value) || value.length>50) invalid('网站关键字最多 50 个')
    return [...new Set(value.map(item=>text(item,80)).filter(Boolean))]
  }
  return {id, name:text(data.name)||id, description:titles(data.description),url:base,
    keywords:titles({ 'zh-CN':Array.isArray(data.keywords?.['zh-CN']) ? data.keywords['zh-CN'].join(', ') : data.keywords?.['zh-CN'], en:Array.isArray(data.keywords?.en) ? data.keywords.en.join(', ') : data.keywords?.en }),
    homepage, primaryColor, navigation, logo:picture('logo',data.logo),favicon:picture('favicon',data.favicon),
    ...previewOptions(data), i18n:settings(data.i18n ?? readConfig().i18n)}
}

export function siteConfig(id) {
  const file=configPath(id)
  return normalizeSite(id,JSON.parse(readFileSync(file,'utf8')))
}

function replaceFile(path,data) {
  const tmp=path+'.'+randomUUID()+'.tmp'
  try {
    writeFileSync(tmp,data,{flag:'wx'})
    renameSync(tmp,path)
  } finally { try { unlinkSync(tmp) } catch {} }
}

export function writeSiteConfig(id,config) {
  const path=configPath(id)
  const dir='sites/'+id+'/assets'
  const uploads=[]
  for (const key of brandKeys) {
    const value=picture(key,config[key])
    if (!value) continue
    if (brandType(value)) {
      brandFile(id,value)
      continue
    }
    const [header,encoded]=value.split(',')
    const mime=header.slice(5,-7)
    const ext=Object.keys(brandTypes).find(k=>brandTypes[k]===mime) || 'ico'
    const bytes=Buffer.from(encoded,'base64')
    if (!bytes.length || bytes.length>1024*1024) invalid('品牌图片必须在 1 MB 以内')
    config[key]='assets/'+key+'.'+ext
    uploads.push(['sites/'+id+'/'+config[key],bytes])
  }
  mkdirSync('sites/'+id,{recursive:true})
  if (uploads.length) {
    mkdirSync(dir,{recursive:true})
    if (!lstatSync(dir).isDirectory()) invalid('品牌图片目录无效')
    for (const [file,bytes] of uploads) replaceFile(file,bytes)
  }
  replaceFile(path,JSON.stringify(config,null,2)+'\n')
}

export function saveSite(root,node,fields) {
  if (typeof fields.isSite !== 'boolean') invalid('网站开关无效')
  node.isSite=fields.isSite
  if (!node.isSite) return
  const id=fields.siteId
  const path=configPath(id)
  if (node.siteId && node.siteId !== id) invalid('已关联的网站标识不能修改')
  if (!node.siteId && lstatSync(path,{throwIfNoEntry:false})) invalid('网站配置已存在，请更换标识')
  node.siteId=id
  siteFolders(root)
  const config=normalizeSite(id,fields.site)
  const ids=new Set()
  function collect(child) {
    if (child.children) child.children.forEach(collect)
    else ids.add(child.id.slice(node.id.length+1))
  }
  collect(node)
  if ([config.homepage,...config.navigation.map(n=>n.target)].some(key=>key && !ids.has(key)))
    invalid('首页或导航引用了站点之外或已删除的文档')
  writeSiteConfig(id,config)
}
