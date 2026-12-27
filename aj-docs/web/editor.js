import render from './editor-template.js'

if (!window.Vue || !window.ViewUIPlus) {
  document.querySelector('#app').textContent = '无法加载编辑器，请检查与 unpkg.com 的连接并刷新页面。'
  throw Error('Vue or View UI Plus unavailable')
}

const { createApp, ref, computed, watch, onMounted, onUnmounted, nextTick } = Vue
const { Button, Input, Modal, Tag, Tree, Icon, Split, Drawer, Switch } = ViewUIPlus

async function api(route, body, key) {
  const url = new URL('/api/' + route, location.origin)
  if (key) url.searchParams.set('id', key)
  const res = await fetch(url, body === undefined ? {} :
    { method:'POST', headers:{'X-AJ-Docs':'1'}, body })
  const text = await res.text()
  if (!res.ok) throw Object.assign(Error(text), {status:res.status})
  return text
}

function usePreview(id, source, report) {
  const html = ref('')
  watch([id, source], ([key, text], _, cleanup) => {
    if (!key) return
    let stale = false
    const timer = setTimeout(async () => {
      try {
        const result = await api('preview', text, key)
        if (!stale) html.value = result
      } catch (e) { if (!stale) report(e.message) }
    }, 180)
    cleanup(() => { stale = true; clearTimeout(timer) })
  })
  return html
}

function setup() {
  const optionsOpen = ref(false)
  const themes=ref([])
  const previewSettings=ref({theme:'default',watch:true})
  const sites=ref([])
  const buildState=ref({})
  const buildMenu=ref(false)
  const panel=ref('基本设置')
  const currentSite=computed(()=>sites.value.find(item=>id.value.startsWith(item.id+'/')))
  const activeTarget=computed(()=>currentSite.value?.siteId || 'preview')
  const latest=computed(()=>buildState.value[activeTarget.value])
  const editingSite=computed(()=>properties.value?.fields.site)
  let statusTimer
  async function pollStatus() {
    try { buildState.value=JSON.parse(await api('status')) }
    catch { /* 开发服务重启后自动重新读取 */ }
  }
  async function savePreview() {
    if (await syncOptions({preview:previewSettings.value})) {
      optionsOpen.value=false
      message.value='全局预览设置已保存'
    }
  }
  const convertToWebp = ref(true)
  const optionsPending = ref(false)
  const optionsError = ref('')

  const locale = ref('zh-CN')
  const translation = ref(null)
  const languages = ref([])
  const globalLanguages = ref(false)
  const siteLanguages = ref(false)
  const multilingual = computed(() => globalLanguages.value || siteLanguages.value)
  watch(currentSite, async (site, previous, cleanup) => {
    let stale = false
    cleanup(() => { stale = true })
    siteLanguages.value = false
    if (!site) return
    try {
      const options = JSON.parse(await api('site',undefined,site.siteId))
      if (!stale) siteLanguages.value = options.i18n.enabled
    } catch (e) {
      if (!stale) error.value = e.message
    }
  })
  const languageForm = ref({})
  const suffix = computed(() => languages.value.find(l => l.code === locale.value)?.suffix || '')

  async function syncOptions(update) {
    optionsPending.value = true
    optionsError.value = ''
    try {
      const options = JSON.parse(await api('options', JSON.stringify(update)))
      if (!options.i18n) throw Error('请重启开发服务以启用多语言功能')
      themes.value=options.themes || []
      if (!update || update.preview) previewSettings.value=options.preview || {theme:'default',watch:true}
      convertToWebp.value = options.image.convertToWebp
      languages.value = options.i18n.locales
      globalLanguages.value = options.i18n.enabled
      if (!update || update.i18n) languageForm.value = {...options.i18n}
      if (!multilingual.value && locale.value !== 'zh-CN' && !dirty.value) await openDoc(id.value)
      return true
    } catch (e) {
      optionsError.value = e.message
      if (update?.image) convertToWebp.value = !convertToWebp.value
    } finally {
      optionsPending.value = false
    }
  }

  watch(optionsOpen, open => {
    if (open && !optionsPending.value) syncOptions()
  })
  function saveWebpOption(enabled) {
    return syncOptions({image:{convertToWebp:enabled}})
  }

  async function saveLanguages() {
    if (!languageForm.value.enabled && locale.value !== 'zh-CN' && dirty.value) {
      optionsError.value = '请先保存当前译文再关闭多语言'
      return
    }
    if (await syncOptions({i18n:languageForm.value})) {
      optionsOpen.value = false
      message.value = '语言设置已保存'
    }
  }

  const dark = ref(document.documentElement.dataset.theme === 'dark')
  watch(dark, enabled => {
    const theme = enabled ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    document.cookie = 'aj_docs_theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Strict'
  })
  const treeWidth = ref('260px')
  const id = ref(''), nodes = ref([]), source = ref(''), saved = ref('')
  const dirty = computed(() => source.value !== saved.value)
  const busy = ref(false), error = ref(''), message = ref('正在加载')
  const dialog = ref(null), filename = ref(''), menu = ref(null)
  const editor = ref(null), preview = ref(null), picker = ref(null)
  const html = usePreview(id, source, text => { error.value = text })
  watch(html, () => {
    if (preview.value) window.highlightCode(preview.value)
  }, {flush:'post'})

  async function run(task) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try { await task() }
    catch (e) { error.value = e.message }
    finally { busy.value = false }
  }

  async function openDoc(key, code = 'zh-CN') {
    const text = await api('doc?locale=' + code, undefined, key)
    locale.value = code
    id.value = key
    source.value = saved.value = text
    message.value = '已保存'
    await nextTick()
    preview.value.scrollTop = editor.value.scrollTop = 0
  }

  async function switchLanguage(lang) {
    if (lang.code === locale.value) return
    if (dirty.value) {
      if (!confirm('保存当前修改后切换语言？')) return
      await save()
    }
    try { await openDoc(id.value,lang.code) }
    catch (e) {
      if (e.status !== 404 || !lang.suffix) throw e
      translation.value = lang
    }
  }

  async function createTranslation(copy) {
    const {code} = translation.value
    const text = copy ? await api('doc',undefined,id.value) : ''
    await api('doc?create&locale=' + code,text,id.value)
    await openDoc(id.value,code)
    translation.value = null
    editor.value.focus()
  }

  const discard = () => !dirty.value || confirm('放弃当前未保存的修改？')

  const join = (parent, name) => parent ? parent + '/' + name : name
  const parentOf = path => path.split('/').slice(0,-1).join('/')
  const affectsCurrent = (kind, path) => kind === 'doc' ? id.value === path : id.value.startsWith(path + '/')
  const labels = {properties:'目录属性',mkdir:'新增子目录', doc:'新增文档', rename:'重命名目录', delete:'删除目录'}
  const docLabels = {properties:'文档属性', rename:'重命名文档', delete:'删除文档'}
  const collapsed = new Set()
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
      panel.value='基本设置'
      properties.value={id:path,title:node.title,locked:!!node.siteId,choices,fields}
    })
  }

  function addLink() {
    editingSite.value.navigation.push({type:'doc',title:{},target:'',url:'',newWindow:false})
  }
  function moveLink(index,to) {
    const links=editingSite.value.navigation
    if (to>=0 && to<links.length) links.splice(to,0,links.splice(index,1)[0])
  }
  function readBrand(event,key) {
    const file=event.target.files[0]
    if (!file) return
    const data=editingSite.value
    event.target.value=''
    error.value=''
    if (file.size>1024*1024) {error.value='图片不能超过 1 MB';return}
    const reader=new FileReader()
    reader.onload=()=>{data[key]=reader.result}
    reader.onerror=()=>{error.value='读取图片失败'}
    reader.readAsDataURL(file)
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
        node.expand = !collapsed.has(node.id)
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
    if (action === 'buildSite') return run(()=>publish(folders.get(path).siteId))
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
        id.value = source.value = saved.value = html.value = ''
        message.value = '请选择或新建文档'
      }
    }
    dialog.value = null
    if (kind === 'folder') collapsed.delete(path)
    const first = await refreshTree()
    if (action === 'doc') {
      await openDoc(key)
      editor.value.focus()
    } else if (!id.value && first) await openDoc(first)
  }

  async function save() {
    if (!id.value) return
    if (dirty.value) await api('doc?locale=' + locale.value, source.value, id.value)
    saved.value = source.value
    message.value = '已保存'
  }

  function pasteImages(event) {
    const files = Array.from(event.clipboardData?.files ?? []).filter(file => file.type.startsWith('image/'))
    if (!files.length) return
    event.preventDefault()
    insertImages(files)
  }

  function pickImages(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''
    insertImages(files)
  }

  function insertImages(files) {
    if (!id.value || !files.length) return
    const area = editor.value
    const {selectionStart, selectionEnd} = area
    run(async () => {
      const links = []
      for (const file of files) {
        const path = await api('upload', file, id.value)
        links.push('![图片](' + path + ')')
      }
      area.setRangeText(links.join('\n'), selectionStart, selectionEnd, 'end')
      source.value = area.value
      area.focus()
    })
  }

  async function download() {
    const result = await api('export?locale=' + locale.value, source.value, id.value)
    const link = document.createElement('a')
    link.download = id.value.split('/').pop() + suffix.value + '.html'
    link.href = URL.createObjectURL(new Blob([result], {type:'text/html'}))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }

  async function publish(target='preview') {
    buildMenu.value=false
    const label=target==='preview' ? '全局预览' : target==='all' ? '所有独立网站' : target
    if (dirty.value && (target==='preview'||target===activeTarget.value||(target==='all'&&currentSite.value))) {
      if (!confirm('保存当前修改并构建'+label+'？')) return
      await save()
    }
    message.value='正在构建 '+label
    try {
      await api('build','',target)
      message.value=label+' 已构建'
    } finally { await pollStatus() }
  }

  function shortcut(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      if (properties.value) run(() => saveProperties(properties.value))
      else if (!dialog.value) run(save)
    }
    if (e.key === 'Escape') hideMenu()
  }
  function hideMenu() { menu.value = null; buildMenu.value=false }
  function beforeLeave(e) {
    if (dirty.value) { e.preventDefault(); e.returnValue = true }
  }
  onMounted(() => {
    pollStatus()
    statusTimer=setInterval(pollStatus,3000)
    window.addEventListener('keydown', shortcut)
    window.addEventListener('beforeunload', beforeLeave)
    window.addEventListener('click', hideMenu)
    window.addEventListener('resize', hideMenu)
    run(async () => {
      await syncOptions()
      const first = await refreshTree()
      if (first) await openDoc(first)
      else message.value = '请新建文档'
    })
  })
  onUnmounted(() => {
    clearDrag()
    clearInterval(statusTimer)
    window.removeEventListener('keydown', shortcut)
    window.removeEventListener('beforeunload', beforeLeave)
    window.removeEventListener('click', hideMenu)
    window.removeEventListener('resize', hideMenu)
  })

  function toggle(node) {
    if (node.expand) collapsed.delete(node.id)
    else collapsed.add(node.id)
  }

  let dragging = null
  let expandTimer
  const drop = ref(null)
  function setDrop(target) {
    if (drop.value?.node === target?.node && drop.value?.position === target?.position) return
    clearTimeout(expandTimer)
    drop.value = target
    if (target?.position !== 'inside') return
    const { node } = target
    if (node.expand || !node.children.length) return
    expandTimer = setTimeout(() => {
      node.expand = true
      toggle(node)
    }, 1000)
  }

  function clearDrag() {
    dragging = null
    setDrop(null)
  }

  function beginDrag(event, node) {
    hideMenu()
    if (!node.id || busy.value) return event.preventDefault()
    dragging = {parent:parentOf(node.id), title:node.title, id:node.id, kind:node.kind}
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('application/x-aj-docs', node.title)
  }

  function dropTarget(event, node) {
    if (!dragging || busy.value || (dragging.id === node.id && dragging.kind === node.kind)) return null
    const rect = event.currentTarget.getBoundingClientRect()
    const y = (event.clientY - rect.top) / rect.height
    const inside = node.kind === 'folder' && (!node.id || (y >= 0.25 && y <= 0.75))
    const destination = inside ? node.id : parentOf(node.id)
    if (dragging.kind === 'folder' &&
        (destination === dragging.id || destination.startsWith(dragging.id + '/'))) return null
    return {node, destination, position:inside ? 'inside' : y < 0.5 ? 'before' : 'after'}
  }

  function dragOver(event, node) {
    setDrop(dropTarget(event, node))
    if (!drop.value) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }

  function dragLeave(event, node) {
    if (!event.currentTarget.contains(event.relatedTarget) && drop.value?.node === node)
      setDrop(null)
  }

  function reorder(event, node) {
    const target = dropTarget(event, node)
    if (!target) return clearDrag()
    event.preventDefault()
    const { parent, title, id:oldId, kind } = dragging
    const { destination, position } = target
    const move = {from:title, target:node.title, position, destination}
    const moving = parent !== destination
    if (moving && kind === 'doc' && oldId === id.value && dirty.value) move.draft = source.value
    clearDrag()
    run(async () => {
      const json = await api('tree', JSON.stringify(move), parent)
      collapsed.delete(destination)
      if (moving) {
        const newId = join(destination, oldId.split('/').pop())
        if (affectsCurrent(kind, oldId)) id.value = newId + id.value.slice(oldId.length)
        if (kind === 'folder') {
          for (const path of [...collapsed]) {
            if (path === oldId || path.startsWith(oldId + '/')) {
              collapsed.delete(path)
              collapsed.add(newId + path.slice(oldId.length))
            }
          }
        }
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

  function nodeIcon(node) {
    if (node.isSite) return 'md-globe'
    if (node.kind === 'doc') return 'md-document'
    return node.expand ? 'ios-folder-open' : 'ios-folder'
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

  function onEdit() {
    error.value = ''
    message.value = '已保存'
  }

  function preventNavigation(event) {
    if (event.target.closest('a')) event.preventDefault()
  }

  return {
    languages, locale, suffix, multilingual, languageForm, saveLanguages, translation, switchLanguage, createTranslation,
    optionsOpen, convertToWebp, optionsPending, optionsError, saveWebpOption, dark,
    busy, error, message, dirty, run, save, download, publish,
    sites, currentSite, buildState, latest, activeTarget, buildMenu, themes, previewSettings, savePreview,
    editingSite, panel, addLink, moveLink, readBrand,
    treeWidth, nodes, id, toggle, nodeIcon, select, menu, showMenu, hideMenu,
    drop, beginDrag, clearDrag, dragOver, dragLeave, reorder,
    editor, picker, preview, source, html, pickImages, pasteImages, onEdit, preventNavigation,
    properties, openProperties, saveProperties,
    dialog, filename, start, cancel, submit, affectsCurrent
  }
}

createApp({
  components: { Button, Input, Modal, Tag, Tree, Icon, Split, Drawer, Switch },
  setup,
  render
}).use(ViewUIPlus).mount('#app')

