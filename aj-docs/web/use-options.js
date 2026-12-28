import { api } from './api.js'

export function useOptions({ message, locale, dirty, onLanguagesChanged }) {
  const { ref, watch } = Vue
  const optionsOpen = ref(false)
  const themes = ref([])
  const previewSettings = ref({ theme: 'default', watch: true })
  const languages = ref([])
  const globalLanguages = ref(false)
  const languageForm = ref({})
  async function savePreview() {
    if (await syncOptions({ preview: previewSettings.value })) {
      optionsOpen.value = false
      message.value = '全局预览设置已保存'
    }
  }
  const convertToWebp = ref(true);
  const optionsPending = ref(false);
  const optionsError = ref('');

  async function syncOptions(update) {
    optionsPending.value = true;
    optionsError.value = '';

    try {
      const options = JSON.parse(await api('options', JSON.stringify(update)))
      if (!options.i18n) throw Error('请重启开发服务以启用多语言功能')
      themes.value = options.themes || []
      if (!update || update.preview) previewSettings.value = options.preview || { theme: 'default', watch: true }
      convertToWebp.value = options.image.convertToWebp
      languages.value = options.i18n.locales
      globalLanguages.value = options.i18n.enabled
      if (!update || update.i18n) languageForm.value = { ...options.i18n }
      await onLanguagesChanged(globalLanguages.value)
      return true
    } catch (e) {
      optionsError.value = e.message
      if (update?.image) convertToWebp.value = !convertToWebp.value
    } finally {
      optionsPending.value = false
    }
  }

  watch(optionsOpen, open => {
    if (open && !optionsPending.value) 
      syncOptions();
  })
  function saveWebpOption(enabled) {
    return syncOptions({ image: { convertToWebp: enabled } })
  }

  async function saveLanguages() {
    if (!languageForm.value.enabled && locale.value !== 'zh-CN' && dirty.value) {
      optionsError.value = '请先保存当前译文再关闭多语言'
      return
    }
    if (await syncOptions({ i18n: languageForm.value })) {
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
  return {
    themes, languages, globalLanguages, languageForm, optionsOpen, convertToWebp, optionsPending,
    optionsError, previewSettings, dark, savePreview, saveLanguages, saveWebpOption, syncOptions
  }
}
