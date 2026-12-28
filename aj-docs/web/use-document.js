import { api } from './api.js'

function usePreview(id, source, report) {
  const { ref, watch } = Vue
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

export function useDocument({ run, error, message }) {
  const { ref, computed, watch, nextTick } = Vue
  const id=ref(''), source=ref(''), saved=ref('')
  const dirty=computed(()=>source.value !== saved.value)
  const locale = ref('zh-CN')
  const translation = ref(null)
  const editor = ref(null), preview = ref(null), picker = ref(null)
  const html = usePreview(id, source, text => { error.value = text })
  watch(html, () => {
    if (preview.value) window.highlightCode(preview.value)
  }, {flush:'post'})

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

  function onEdit() {
    error.value = ''
    message.value = '已保存'
  }

  function preventNavigation(event) {
    if (event.target.closest('a')) event.preventDefault()
  }

  function clearDoc() {
    id.value = source.value = saved.value = html.value = ''
    message.value = '请选择或新建文档'
  }

  return {
    id, locale, translation, source, dirty, editor, picker, preview, html, openDoc, save,
    switchLanguage, createTranslation, pickImages, pasteImages, onEdit, preventNavigation, clearDoc
  }
}
