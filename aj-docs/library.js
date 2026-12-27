import { lstatSync, mkdirSync, readdirSync, renameSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { locales, language, sourceLocale } from './i18n.js'
import { saveSite,siteFolders } from './sites.js'
import { randomUUID } from 'node:crypto'
import { dirname, join } from 'node:path'

function validName(name) {
  return /^[\p{L}\p{N}_-]{1,80}$/u.test(name) &&
    !/^(index|con|prn|aux|nul|com\d|lpt\d)$/i.test(name)
}

export function validId(id) {
  return id.split('/').every(validName)
}

function reject(message) {
  throw Object.assign(new Error(message), {code:'INVALID_PATH'})
}

// Check every component, including Windows junctions, before accessing a path.
export function directory(id = '') {
  const parts = id ? id.split('/') : []
  if (id && (!validId(id) || /^assets$/i.test(parts[0]))) reject('目录名无效或为保留目录')
  let path = 'docs'
  for (const part of ['', ...parts]) {
    if (part) path += '/' + part
    if (!lstatSync(path).isDirectory()) reject('不能访问链接或非目录节点')
  }
  return path
}

export function documentPath(id, locale = sourceLocale) {
  const parts = id.split('/')
  const leaf = parts.pop()
  if (!validId(id)) reject('文档路径无效')
  const path = directory(parts.join('/')) + '/' + leaf + language(locale).suffix + '.md'
  const stat = lstatSync(path, {throwIfNoEntry:false})
  if (stat && !stat.isFile()) reject('文档必须是普通文件')
  return path
}

export function imageDirectory(id, create = false) {
  const doc = documentPath(id)
  if (create && !lstatSync(doc).isFile()) reject('请选择已存在的文档')
  const path = join(dirname(doc), 'images')
  const stat = lstatSync(path, {throwIfNoEntry:false})
  if (stat && !stat.isDirectory()) reject('images 必须是普通目录，不能是文件或链接')
  if (!stat && create) mkdirSync(path)
  return path
}

function scan(id = '') {
  const children = []
  for (const item of readdirSync(directory(id), {withFileTypes:true})) {
    const name = item.name
    const key = id ? id + '/' + name : name
    if (item.isDirectory() && validName(name) && (id || !/^assets$/i.test(name))) {
      const child = scan(key)
      // Keep existing document folders named images, but omit image-only folders.
      if (!/^images$/i.test(name) || child.children.length) children.push(child)
    } else if (item.isFile() && name.endsWith('.md') && validName(name.slice(0,-3))) {
      children.push({kind:'doc', id:key.slice(0,-3), title:name, isHidden:false})
    }
  }
  children.sort((a,b) => a.kind === b.kind ? a.title.localeCompare(b.title,'zh',{numeric:true}) :
    a.kind === 'folder' ? -1 : 1)
  return {kind:'folder', id, title:id.split('/').pop() || '文档库', children}
}

const indexFile = 'tree.json'

function persist(root, previous) {
  const json = JSON.stringify(root, null, 2) + '\n'
  if (json === previous) return
  const tmp = indexFile + '.' + randomUUID() + '.tmp'
  writeFileSync(tmp, json, {flag:'wx'})
  renameSync(tmp, indexFile)
}

// Restore order and visibility from the index, but derive paths from disk.
function applyIndex(folder, saved) {
  if (!Array.isArray(saved?.children)) reject('tree.json 目录结构无效，请检查 children')
  const remaining = new Map(folder.children.map(child => [child.title, child]))
  const ordered = []
  for (const entry of saved.children) {
    const child = remaining.get(entry?.title)
    if (!child) continue
    remaining.delete(child.title)
    if (entry.titles) child.titles = cleanTitles(entry.titles)
    if (child.kind === 'folder') {
      if (entry.siteId) {
        child.siteId=entry.siteId
        child.isSite=entry.isSite === true
      }
      applyIndex(child, entry)
    }
    else child.isHidden = entry.isHidden === true
    ordered.push(child)
  }
  folder.children = ordered.concat([...remaining.values()])
}

export function tree({sync = true} = {}) {
  const root = scan()
  let previous
  try { previous = readFileSync(indexFile, 'utf8') }
  catch (e) { if (e.code !== 'ENOENT') throw e }
  if (previous !== undefined) {
    let saved
    try { saved = JSON.parse(previous.replace(/^\uFEFF/, '')) }
    catch { reject('tree.json 解析失败，请检查 JSON 格式') }
    applyIndex(root, saved)
  }
  siteFolders(root)
  if (sync) persist(root, previous)
  return root
}

function siblings(root, parent) {
  let current = root
  for (const part of parent ? parent.split('/') : []) {
    current = current.children.find(node => node.kind === 'folder' && node.title === part)
    if (!current) reject('目录已变更，请刷新后重试')
  }
  return current.children
}

function variants(path) {
  return locales.map(({suffix}) => path.slice(0,-3) + suffix + '.md')
}

function existingFiles(path) {
  return variants(path).filter(file => {
    const stat = lstatSync(file, {throwIfNoEntry:false})
    if (stat && !stat.isFile()) reject('语言版本必须是普通文件')
    return !!stat
  })
}

function relocate(from, to, doc, undo = []) {
  const files = doc ? existingFiles(from) : [from]
  const targets = doc ? variants(to) : [to]
  if (targets.some(file => lstatSync(file, {throwIfNoEntry:false}))) reject('目标已存在同名文件或译文')
  try {
    for (const file of files) {
      const dest = doc ? to.slice(0,-3) + file.slice(from.length-3) : to
      renameSync(file, dest)
      undo.push(() => renameSync(dest, file))
    }
  } catch (error) {
    while (undo.length) undo.pop()()
    throw error
  }
}

// 同一目录中的其他文档可能共用图片，因此只复制引用的文件。
function copyImages(id, newId, draft, undo) {
  const text = existingFiles(documentPath(id)).map(file => readFileSync(file,'utf8')).join('\n') + '\n' + draft
  const names = new Set(Array.from(text.matchAll(/images\/([a-f0-9]{64}\.(?:png|jpeg|webp|gif))\b/g), m => m[1]))
  if (!names.size) return
  const source = imageDirectory(id)
  const dest = imageDirectory(newId)
  for (const name of names) {
    const file = join(source, name)
    const stat = lstatSync(file, {throwIfNoEntry:false})
    if (!stat) continue
    if (!stat.isFile()) reject('图片必须是普通文件')
    if (!lstatSync(dest, {throwIfNoEntry:false})) {
      mkdirSync(dest)
      undo.push(() => rmdirSync(dest))
    }
    const target = join(dest, name)
    const existing = lstatSync(target, {throwIfNoEntry:false})
    const bytes = readFileSync(file)
    if (existing) {
      if (!existing.isFile() || !readFileSync(target).equals(bytes)) reject('目标目录存在内容不同的同名图片')
    } else {
      writeFileSync(target, bytes, {flag:'wx'})
      undo.push(() => unlinkSync(target))
    }
  }
}

export function reorder(parent, move) {
  const root = tree()
  const items = siblings(root, parent)
  const {from, target, position, destination = parent, draft = ''} = move || {}
  if (typeof destination !== 'string' || typeof draft !== 'string' ||
      !['before','after','inside'].includes(position)) reject('移动参数无效')
  const dest = siblings(root, destination)
  const index = items.findIndex(node => node.title === from)
  const anchor = dest.find(node => node.title === target)
  if (index < 0 || (position !== 'inside' && (!anchor || items[index] === anchor)))
    reject('节点已变更，请刷新后重试')
  const [node] = items.splice(index, 1)
  if (node.kind === 'folder' && (destination === node.id || destination.startsWith(node.id + '/')))
    reject('不能将目录移入自身或其子目录')
  if (position === 'inside') dest.push(node)
  else dest.splice(dest.indexOf(anchor) + Number(position === 'after'), 0, node)
  siteFolders(root)
  if (parent === destination) {
    persist(root)
    return root
  }
  if (!destination && /^assets$/i.test(from)) reject('根目录下的 assets 为保留目录')
  const oldPath = join(directory(parent), from)
  const newPath = join(directory(destination), from)
  if (lstatSync(newPath, {throwIfNoEntry:false})) reject('目标目录已存在同名文件或目录')
  const undo = []
  try {
    if (node.kind === 'doc') {
      const newId = (destination ? destination + '/' : '') + from.slice(0,-3)
      copyImages(node.id, newId, draft, undo)
    }
    relocate(oldPath, newPath, node.kind === 'doc', undo)
    const updated = scan()
    applyIndex(updated, root)
    persist(updated)
    return updated
  } catch (e) {
    for (const revert of undo.reverse()) revert()
    throw e
  }
}

export function list(node = tree()) {
  return node.kind === 'doc' ? [node.id] : node.children.flatMap(list)
}

function cleanTitles(values) {
  const titles = {}
  for (const {code} of locales) {
    const value = values?.[code]
    if (value == null || value === '') continue
    if (typeof value !== 'string' || value.length > 150) reject('目录标题不能超过 150 字')
    if (value.trim()) titles[code] = value.trim()
  }
  return Object.keys(titles).length ? titles : undefined
}

export function updateProperties(id, properties) {
  const kind = properties?.kind ?? 'doc'
  if (!validId(id) || !['folder','doc'].includes(kind) ||
      (kind === 'doc' && typeof properties?.isHidden !== 'boolean')) reject('节点属性无效')
  const root = tree()
  const parent = id.split('/').slice(0,-1).join('/')
  const node = siblings(root, parent).find(item => item.kind === kind && item.id === id)
  if (!node) reject('节点已变更，请刷新后重试')
  if (kind === 'doc') node.isHidden = properties.isHidden
  if (properties.titles) node.titles = cleanTitles(properties.titles)
  if (kind === 'folder' && properties.isSite !== undefined) saveSite(root,node,properties)
  persist(root)
  return root
}

export function changeNode(kind, action, id, name) {
  const root = tree()
  const doc = kind === 'doc'
  if (doc && !['rename','delete'].includes(action)) reject('无效文档操作')
  const from = doc ? documentPath(id) : directory(id)
  if (doc) lstatSync(from)
  if (action !== 'mkdir' && !id) reject('不能修改文档库根目录')
  if (action === 'delete') {
    mkdirSync('.trash', {recursive:true})
    if (!lstatSync('.trash').isDirectory()) reject('回收目录不可用')
    const target = '.trash/' + randomUUID() + '/' + id + (doc ? '.md' : '')
    mkdirSync(target.slice(0,target.lastIndexOf('/')), {recursive:true})
    relocate(from, target, doc)
    tree()
    return
  }
  const parent = action === 'mkdir' ? id : id.split('/').slice(0,-1).join('/')
  if (!validName(name) || (!doc && !parent && /^assets$/i.test(name))) reject('名称无效或为保留名称')
  const to = directory(parent) + '/' + name + (doc ? '.md' : '')
  if (from === to) return
  if (lstatSync(to, {throwIfNoEntry:false})) throw Object.assign(new Error(), {code:'EEXIST'})
  if (action === 'mkdir') mkdirSync(to)
  else if (action === 'rename') {
    const node = siblings(root, parent).find(item => item.kind === kind && item.id === id)
    if (!node) reject('节点已变更，请刷新后重试')
    relocate(from, to, doc)
    node.title = name + (doc ? '.md' : '')
  }
  else reject('无效目录操作')
  const updated = scan()
  applyIndex(updated, root)
  persist(updated)
}
