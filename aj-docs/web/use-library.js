import { api } from './api.js'
import { join, parentOf } from './paths.js'

export function useLibrary({ doc, options, sites, requestBuild, busy, error, message, run }) {
  const { ref } = Vue
  const { id, dirty, source, openDoc, editor, clearDoc } = doc
  const { globalLanguages, languageForm } = options
  const nodes = ref([])
  const dialog = ref(null), filename = ref(''), menu = ref(null)
  const discard = () => !dirty.value || confirm('放弃当前未保存的修改？')

  const affectsCurrent = (kind, path) => kind === 'doc' ? id.value === path : id.value.startsWith(path + '/')
  const labels = {properties:'目录属性',mkdir:'新增子目录', doc:'新增文档', rename:'重命名目录', delete:'删除目录'}
  const docLabels = {properties:'文档属性', rename:'重命名文档', delete:'删除文档'}
  const expanded = new Set(['']) // 初始只展开文档库根节点
  const documents = new Map()
  const folders = new Map()
  const properties = ref(null)

  function openProperties(path,kind='doc') {
    const node=(kind==='doc' ? documents : folders).get(path)
    if (!node) return
    run(async()=>{
      const fields={kind,isHidden:node.isHidden,titles:{...node.titles}}
      const choices=[]
      if (kind==='folder') {
        for (const key of documents.keys()) if (key.startsWith(path+'/')) choices.push(key.slice(path.length+1))
        fields.isSite=!!node.isSite
        fields.siteId=node.siteId || node.title.toLowerCase().replace(/[^a-z0-9_-]/g,'')
        fields.site=node.siteId ? JSON.parse(await api('site',undefined,node.siteId)) : {
          name:node.titles?.['zh-CN'] || node.title,description:{},keywords:{},theme:'default',watch:true,
          primaryColor:'#1d63c5',url:'',homepage:'',logo:'',favicon:'',navigation:[],
          i18n:{enabled:globalLanguages.value,defaultLocale:languageForm.value.defaultLocale || 'zh-CN',fallback:languageForm.value.fallback || 'default'}
        }
      }
      properties.value={id:path,title:node.title,locked:!!node.siteId,choices,fields}
    })
  }

  async function saveProperties({id, fields}) {
    await refreshTree(await api('properties', JSON.stringify(fields), id))
    properties.value = null
    message.value = '属性已保存，重新发布后生效'
  }

  async function refreshTree(json) {
    const root = JSON.parse(json ?? await api('tree'))
    documents.clear()
    folders.clear()
    sites.value=[]
    let first
    function prepare(node) {
      if (node.kind === 'doc') {
        documents.set(node.id, node)
        first ??= node.id
      } else {
        folders.set(node.id,node)
        if (node.isSite) sites.value.push({id:node.id,siteId:node.siteId,title:node.title})
        node.expand = expanded.has(node.id)
        node.children.forEach(prepare)
      }
    }
    prepare(root)
    nodes.value = [root]
    return first
  }

  function start(action, path, kind = 'folder') {
    menu.value = null
    error.value = ''
    if (action === 'buildSite') return requestBuild(folders.get(path).siteId)
    if (action === 'viewSite') return window.open('/sites/'+folders.get(path).siteId+'/','_blank','noopener')
    if (action === 'toggleWatch') return run(async()=>{
      const node=folders.get(path)
      const site=JSON.parse(await api('site',undefined,node.siteId))
      site.watch=!site.watch
      await saveProperties({id:path,fields:{kind:'folder',isSite:true,siteId:node.siteId,site}})
      message.value=site.watch ? '自动监听已开启' : '自动监听已关闭'
    })
    if (action === 'properties') return openProperties(path,kind)
    filename.value = action === 'rename' ? path.split('/').pop() : ''
    const doc = kind === 'doc'
    dialog.value = {
      action, path, kind,
      title: (doc ? docLabels : labels)[action],
      deleting: action === 'delete',
      location: '文档库' + (path ? ' / ' + path : '') + (doc ? '.md' : ''),
      placeholder: doc || action === 'doc' ? '文档名（无需 .md 后缀）' : '目录名'
    }
  }

  async function submit() {
    const {action, path, kind} = dialog.value
    let name = filename.value.trim()
    if (action === 'doc' || kind === 'doc') name = name.replace(/\.md$/i, '')
    if (action !== 'delete' && !/^[\p{L}\p{N}_-]{1,80}$/u.test(name))
      throw Error('请输入 1–80 个文字、数字、下划线或短横线')
    const key = join(path, name)
    if (action === 'doc') {
      if (!discard()) return
      await api('doc?create', '# ' + name + '\n\n', key)
    } else {
      await api(kind + '?action=' + action, action === 'delete' ? path : name, path)
      if (action === 'rename' && affectsCurrent(kind, path))
        id.value = join(parentOf(path), name) + id.value.slice(path.length)
      if (action === 'delete' && affectsCurrent(kind, path)) {
        clearDoc()
      }
    }
    dialog.value = null
    if (action === 'doc' || action === 'mkdir') expanded.add(path)
    else if (kind === 'folder') remapExpanded(path, action === 'rename' ? join(parentOf(path), name) : null)
    const first = await refreshTree()
    if (action === 'doc') {
      await openDoc(key)
      editor.value.focus()
    } else if (!id.value && first) await openDoc(first)
  }

  function toggle(node) {
    if (node.expand) expanded.add(node.id)
    else expanded.delete(node.id)
  }

  function remapExpanded(oldId, newId) {
    for (const path of [...expanded]) {
      if (path === oldId || path.startsWith(oldId + '/')) {
        expanded.delete(path)
        if (newId !== null) expanded.add(newId + path.slice(oldId.length))
      }
    }
  }

  function moveNode(dragging,target) {
    const { parent, title, id:oldId, kind } = dragging
    const { node, destination, position } = target
    const move = {from:title, target:node.title, position, destination}
    const moving = parent !== destination
    if (moving && kind === 'doc' && oldId === id.value && dirty.value) move.draft = source.value
    run(async () => {
      const json = await api('tree', JSON.stringify(move), parent)
      expanded.add(destination)
      if (moving) {
        const newId = join(destination, oldId.split('/').pop())
        if (affectsCurrent(kind, oldId)) id.value = newId + id.value.slice(oldId.length)
        if (kind === 'folder') remapExpanded(oldId, newId)
      }
      await refreshTree(json)
      message.value = moving ? '已移至 ' + (destination || '文档库') : '排序已保存'
    })
  }

  function showMenu(event, node) {
    if (busy.value) return
    const rect = event.currentTarget.getBoundingClientRect()
    const actions = node.kind === 'doc' ? docLabels : node.isSite ?
      {...labels,properties:'目录与网站设置',viewSite:'预览网站 ↗',buildSite:'构建网站',toggleWatch:'切换自动监听'} : labels
    menu.value = {
      path:node.id, kind:node.kind,
      actions:node.id ? actions : {mkdir:labels.mkdir, doc:labels.doc},
      style:{
        left:Math.max(0, Math.min(event.clientX || rect.left, innerWidth - 175)) + 'px',
        top:Math.max(0, Math.min(event.clientY || rect.bottom, innerHeight - (node.isSite ? 326 : 216))) + 'px'
      }
    }
  }

  function select(node) {
    if (node.kind === 'folder') {
      node.expand = !node.expand
      toggle(node)
    } else if (id.value !== node.id && discard()) run(() => openDoc(node.id))
  }

  function cancel() {
    if (busy.value) return
    dialog.value = null
    error.value = ''
  }

  function submitProperties() {
    return run(()=>saveProperties(properties.value))
  }

  return {
    nodes, refreshTree, toggle, select, menu, showMenu, moveNode, properties, openProperties,
    submitProperties, dialog, filename, start, cancel, submit, affectsCurrent
  }
}
