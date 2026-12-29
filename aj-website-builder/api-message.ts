import type { MessageValues } from './web/i18n/types.ts';

export interface ApiMessage {
  error: string;
  key: string;
  values?: MessageValues;
}

/** 返回可翻译的错误，同时保留旧客户端和命令行使用的完整中文信息。 */
export function apiMessage(key: string, text: string, values?: MessageValues): ApiMessage {
  const error: string = values
    ? text.replace(/\{(\w+)\}/g, (token: string, name: string): string => String(values[name] ?? token))
    : text;
  return { key, error, values };
}
