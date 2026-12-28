import './runtime.js'
import render from './editor-template.js'
import { api } from './api.js'
import { useDocument } from './use-document.js'
import { useOptions } from './use-options.js'
import { useLibrary } from './use-library.js'
import { usePublishing } from './use-publishing.js'
import BuildMenu from './components/build-menu.js'
import DocumentTree from './components/document-tree.js'
import PropertiesDrawer from './components/properties-drawer.js'

const { createApp, ref, computed, watch, onMounted, onUnmounted } = Vue
const { Button, Input, Modal, Tag, Split, Drawer, Switch } = ViewUIPlus

function setup() {
  const busy = ref(false), error = ref(''), message = ref('正在加载')
  const treeWidth = ref('260px')
  async function run(task) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try { await task() }
    catch (e) { error.value = e.message }
    finally { busy.value = false }
  }

  const doc = useDocument({ run, error, message })
  const { id, locale, dirty, openDoc, save } = doc
  const sites = ref([])
  const currentSite = computed(()=>sites.value.find(item=>id.value.startsWith(item.id+'/')))
  const siteLanguages = ref(false)
  const options = useOptions({
    message, locale, dirty,
    async onLanguagesChanged(enabled) {
      if (!enabled && !siteLanguages.value && locale.value !== 'zh-CN' && !dirty.value) await openDoc(id.value)
    }
  })
  const { languages, globalLanguages } = options
  const publishing = usePublishing({ currentSite, dirty, save, message, run })
  const { buildMenu, requestBuild } = publishing
  const library = useLibrary({ doc, options, sites, requestBuild, busy, error, message, run })
  const { dialog, menu, properties, submitProperties } = library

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
  const suffix = computed(() => languages.value.find(l => l.code === locale.value)?.suffix || '')

  function shortcut(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      if (properties.value) submitProperties()
      else if (!dialog.value) run(save)
    }
    if (e.key === 'Escape') hideMenu()
  }
  function hideMenu() { menu.value = null; buildMenu.value=false }
  function beforeLeave(e) {
    if (dirty.value) { e.preventDefault(); e.returnValue = true }
  }
  onMounted(() => {
    window.addEventListener('keydown', shortcut)
    window.addEventListener('beforeunload', beforeLeave)
    window.addEventListener('click', hideMenu)
    window.addEventListener('resize', hideMenu)
    run(async () => {
      await options.syncOptions()
      const first = await library.refreshTree()
      if (first) await openDoc(first)
      else message.value = '请新建文档'
    })
  })
  onUnmounted(() => {
    window.removeEventListener('keydown', shortcut)
    window.removeEventListener('beforeunload', beforeLeave)
    window.removeEventListener('click', hideMenu)
    window.removeEventListener('resize', hideMenu)
  })

  return {
    ...doc, ...options, ...publishing, ...library,
    busy, error, message, run, treeWidth, sites, currentSite, multilingual, suffix, hideMenu
  }
}

createApp({
  components: { Button, Input, Modal, Tag, Split, Drawer, Switch, BuildMenu, DocumentTree, PropertiesDrawer },
  setup,
  render
}).use(ViewUIPlus).mount('#app')
