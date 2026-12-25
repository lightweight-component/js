import { lstatSync, mkdirSync, readdirSync, renameSync, readFileSync, writeFileSync } from 'node:fs'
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

export function documentPath(id) {
  const parts = id.split('/')
  const leaf = parts.pop()
  if (!validId(id)) reject('文档路径无效')
  const path = directory(parts.join('/')) + '/' + leaf + '.md'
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
    if (child.kind === 'folder') applyIndex(child, entry)
    else child.isHidden = entry.isHidden === true
    ordered.push(child)
  }
  folder.children = ordered.concat([...remaining.values()])
}

export function tree() {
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
  persist(root, previous)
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

export function reorder(parent, move) {
  const root = tree()
  const items = siblings(root, parent)
  const {from, target, position} = move || {}
  const index = items.findIndex(node => node.title === from)
  const anchor = items.find(node => node.title === target)
  if (index < 0 || !anchor || from === target || !['before','after'].includes(position))
    reject('只能在同一目录内排序，请检查目标节点')
  const [node] = items.splice(index, 1)
  items.splice(items.indexOf(anchor) + Number(position === 'after'), 0, node)
  persist(root)
  return root
}

export function list(node = tree()) {
  return node.kind === 'doc' ? [node.id] : node.children.flatMap(list)
}

export function updateProperties(id, properties) {
  if (!validId(id) || typeof properties?.isHidden !== 'boolean')
    reject('文档路径或隐藏设置无效')
  const root = tree()
  const parent = id.split('/').slice(0,-1).join('/')
  const doc = siblings(root, parent).find(item => item.kind === 'doc' && item.id === id)
  if (!doc) reject('文档已变更，请刷新后重试')
  doc.isHidden = properties.isHidden
  persist(root)
  return root
}

export function changeNode(kind, action, id, name) {
  const root = tree()
  const doc = kind === 'doc'
  if (doc && !['rename','delete'].includes(action)) reject('无效文档操作')
  const from = doc ? documentPath(id) : directory(id)
  if (action !== 'mkdir' && !id) reject('不能修改文档库根目录')
  if (action === 'delete') {
    mkdirSync('.trash', {recursive:true})
    if (!lstatSync('.trash').isDirectory()) reject('回收目录不可用')
    const target = '.trash/' + randomUUID() + '/' + id + (doc ? '.md' : '')
    mkdirSync(target.slice(0,target.lastIndexOf('/')), {recursive:true})
    renameSync(from, target)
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
    renameSync(from, to)
    node.title = name + (doc ? '.md' : '')
  }
  else reject('无效目录操作')
  const updated = scan()
  applyIndex(updated, root)
  persist(updated)
}
