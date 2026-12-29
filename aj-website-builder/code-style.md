# 编码风格约束

对于 ts/js 代码，要求：

## 语句带 ; 结束
每句结束时候带分号表示结束。

## 变量尽可能带上类型声明

对于 const/let 变量尽可能带上类型声明，如果是太复杂冗长的类型，则可不必。

## 函数返回值尽可能带上类型声明

函数返回值尽可能带上类型声明。如果是太复杂冗长的类型，则可不必。如果没返回值，声明 `void`

## 注释上方空一行

## 界面文案与 i18n

- 使用 Vue I18n 和 `web/i18n/index.ts` 导出的 `i18n(key, text, values?)`。模板和 TypeScript 使用同一套函数。
- 第一参数使用稳定的字符串字面量，按 `模块.语义名称` 命名，各段使用小驼峰。通用操作复用 `common` 下的 Key，同一 Key 的中文原文和含义必须一致。
- 第二参数直接写完整的简体中文默认文案，便于根据 UI 搜索代码。简体中文无需重复维护语言包，缺少外语译文时回退到该原文。
- 新增或修改界面文案时同步更新 `web/i18n/locales/en-US.json` 和 `web/i18n/locales/zh-TW.json`。按钮、菜单、提示、弹窗、占位文字、title 和 aria-label 都属于界面文案。
- 动态内容使用具名占位符，译文保留相同的参数名，避免拼接句子。翻译结果以纯文本渲染。用户输入、站点内容、文件路径和模板源码作为数据保留。
- 使用稳定的 ID 进行条件判断、事件分派和列表定位。翻译只负责显示。在模板内调用函数，或使用 `computed` 生成菜单等响应式配置，保证切换语言后立即更新。
- 语言选择器中的语言名称使用对应语言的自称，如简体中文、正體中文、English。

```vue
<template>
  <Button>{{ i18n('common.save', '保存') }}</Button>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
</script>
```

```ts
const message: string = i18n('file.closePrompt', '放弃 {path} 未保存的修改？', { path: doc.path });
```
