/// <reference types="vite/client" />
import type { ApiMessage } from '../../api-message.ts';
import { createI18n } from 'vue-i18n';
import { watch } from 'vue';
import tw from './locales/zh-TW.json' with { type: 'json' };
import en from './locales/en-US.json' with { type: 'json' };
import type { Locale, MessageValues } from './types.ts';

const localeKey: string = 'aj-builder.locale';

export const languagePlugin = createI18n({
  legacy: false,
  globalInjection: false,
  locale: 'zh-CN',
  fallbackLocale: false,
  missingWarn: false,
  fallbackWarn: false,
  messages: { 'zh-CN': {}, 'zh-TW': tw, 'en-US': en },
});

/** 工作台语言，独立于当前站点和页面的语言。 */
export const locale = languagePlugin.global.locale;

export function initLanguage(): void {
  try {
    const saved: string | null = localStorage.getItem(localeKey);
    locale.value = saved === 'en-US' || saved === 'zh-TW' ? saved : 'zh-CN';
  } catch {
    locale.value = 'zh-CN';
  }

  watch(
    locale,
    (language: Locale, previous): void => {
      document.documentElement.lang = language;
      document.title = i18n('editor.home', '首页') + ' · AJ Website Builder';
      if (!previous) return;
      try {
        localStorage.setItem(localeKey, language);
      } catch {
        // 浏览器禁用存储时，仍可在当前会话切换语言。
      }
    },
    { immediate: true },
  );
}

const reportedKeys: Set<string> = new Set();

/** 中文原文保留在调用处，缺少翻译时也用它进行参数插值。 */
export function i18n(key: string, text: string, values: MessageValues = {}): string {
  const composer = languagePlugin.global;
  if (locale.value !== 'zh-CN') {
    if (composer.te(key)) return composer.t(key, values);
    const missing: string = locale.value + ':' + key;
    if (import.meta.env?.DEV && !reportedKeys.has(missing)) {
      reportedKeys.add(missing);
      console.warn('[i18n] 缺少翻译', missing, text);
    }
  }
  return Object.keys(values).length ? composer.rt(text, values) : text;
}

/** 服务端保留简体中文错误信息，当前语言有对应译文时再插入文件名等参数。 */
export function apiError(result: Partial<ApiMessage>): string {
  if (result.key && languagePlugin.global.te(result.key)) {
    return languagePlugin.global.t(result.key, result.values ?? {});
  }
  return result.error || i18n('common.failed', '操作失败');
}
