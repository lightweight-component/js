import { readFileSync } from 'node:fs'

// 源文件的语言不随网站默认语言改变。
export const sourceLocale = 'zh-CN'
export const locales = [
  {code:sourceLocale, name:'简体中文', suffix:''},
  {code:'en', name:'English', suffix:'.en'}
]

export function language(code) {
  const locale = locales.find(item => item.code === code)
  if (!locale) throw Object.assign(Error('不支持的文档语言'), {code:'INVALID_PATH'})
  return locale
}

export function settings(value = {}) {
  const {enabled=true, defaultLocale=sourceLocale, fallback='default'} = value
  language(defaultLocale)
  if (typeof enabled !== 'boolean' || !['default','hide','notice'].includes(fallback))
    throw Object.assign(Error('多语言配置无效'), {code:'INVALID_PATH'})
  return {enabled, defaultLocale:enabled ? defaultLocale : sourceLocale, fallback, locales}
}

export function readConfig() {
  let config
  try { config = JSON.parse(readFileSync('config.json','utf8')) }
  catch (e) { if (e.code === 'ENOENT') return {}
    throw e }
  if (!config || typeof config !== 'object' || Array.isArray(config))
    throw Error('config.json 必须是 JSON 对象')
  return config
}
