<template>
  <div class="aj-source" @keydown.capture="shortcut">
    <div class="source-layout">
      <div v-if="canFormat" class="source-actions">
        <button
          type="button"
          :disabled="formatting"
          :title="i18n('source.formatHint', '格式化选区，未选择时格式化全文 (Shift + Alt + F)')"
          aria-keyshortcuts="Shift+Alt+F"
          @mousedown.prevent
          @click="formatCode"
        >
          {{ formatting ? i18n('source.formatting', '格式化中…') : i18n('source.format', '格式化代码') }}
        </button>
        <span v-if="message" role="status">{{ message }}</span>
        <kbd v-else>Shift + Alt + F</kbd>
      </div>
      <div ref="host" class="source-host"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { i18n } from '../i18n/index.ts';
import { computed, inject, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import { formatHtml, FragmentError } from './format-html';
import { basicSetup } from 'codemirror';
import { EditorView, keymap } from '@codemirror/view';
import { Compartment, EditorState, Transaction, type Extension } from '@codemirror/state';
import { indentWithTab, undo, redo } from '@codemirror/commands';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';

const props = defineProps<{

  /** 当前文件的完整源码。 */
  modelValue: string;

  /** 只读时禁用输入和格式化。 */
  readonly?: boolean;

  /** 决定语法高亮和格式化能力，默认使用 HTML。 */
  language?: 'html' | 'javascript' | 'typescript' | 'njk';
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

// CodeMirror 挂载容器。
const host: Ref<HTMLElement | undefined> = ref<HTMLElement>();

// 宿主可以提供响应式主题，切换时保留选区和撤销历史。
const theme = inject<Readonly<Ref<Extension>> | null>('aj-source-theme', null);
const themeSlot: Compartment = new Compartment();

/** 代码输入区域的读屏名称随界面语言更新。 */
const sourceLabel = computed(() =>
  props.language === 'javascript' || props.language === 'typescript'
    ? i18n('source.template', '模板源码')
    : props.language === 'njk'
      ? i18n('source.nunjucks', 'Nunjucks 源码')
      : i18n('source.html', 'HTML 源码'),
);
const labelSlot: Compartment = new Compartment();
const labelExtension = (): Extension => EditorView.contentAttributes.of({ 'aria-label': sourceLabel.value });
watch(sourceLabel, (): void => {
  view?.dispatch({ effects: labelSlot.reconfigure(labelExtension()) });
});

let view: EditorView;
let syncing: boolean = false;

// 等待 Prettier 返回期间避免重复提交。
const formatting: Ref<boolean> = ref(false);

// 格式化结果或失败原因。
const message: Ref<string> = ref('');
const canFormat: boolean = !props.readonly && (!props.language || props.language === 'html');

async function formatCode(): Promise<void> {
  if (!canFormat || formatting.value || !view) return;
  const state = view.state;
  view.focus();
  formatting.value = true;
  message.value = '';
  try {
    const transaction = await formatHtml(state);
    if (!host.value?.isConnected) return;
    if (view.state.doc !== state.doc || !view.state.selection.eq(state.selection)) {
      message.value = i18n('source.changed', '内容或选区已改变，请重新格式化');
    } else if (transaction) {
      view.dispatch(transaction);
    } else {
      message.value = i18n('source.formatted', '已符合格式');
    }
  } catch (error) {
    message.value =
      error instanceof FragmentError ? error.message : i18n('source.invalid', '格式化失败，请检查 HTML 语法');
  } finally {
    formatting.value = false;
  }
}

function shortcut(event: KeyboardEvent): void {
  if (
    !canFormat ||
    !event.altKey ||
    !event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.code !== 'KeyF'
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  void formatCode();
}

onMounted(() => {
  view = new EditorView({
    parent: host.value,
    doc: props.modelValue,
    extensions: [
      themeSlot.of(theme?.value ?? []),
      basicSetup,
      keymap.of([indentWithTab]),
      EditorView.lineWrapping,
      props.language === 'typescript'
        ? javascript({ typescript: true })
        : props.language === 'javascript'
          ? javascript()
          : html(),
      EditorState.readOnly.of(!!props.readonly),
      labelSlot.of(labelExtension()),
      EditorView.updateListener.of((update) => {
        if (update.docChanged || update.selectionSet) message.value = '';
        if (update.docChanged && !syncing) emit('update:modelValue', update.state.doc.toString());
      }),
    ],
  });
});
if (theme) {
  watch(theme, (extension): void => {
    view?.dispatch({ effects: themeSlot.reconfigure(extension) });
  });
}

watch(
  () => props.modelValue,
  (value) => {
    if (!view || view.state.doc.toString() === value) return;
    syncing = true;
    try {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
        annotations: Transaction.addToHistory.of(false),
      });
    } finally {
      syncing = false;
    }
  },
);
onBeforeUnmount(() => view?.destroy());

defineExpose({
  formatCode,
  focused: (): boolean => view.hasFocus,
  replaceRange(from: number, to: number, insert: string): void {
    if (!props.readonly)
      view.dispatch({ changes: { from, to, insert }, selection: { anchor: from + insert.length } });
  },
  insert(text: string): void {
    if (props.readonly) return;
    view.focus();
    view.dispatch(view.state.replaceSelection(text));
  },
  history(action: string): boolean {
    view.focus();
    return action === 'undo' ? undo(view) : redo(view);
  },
});
</script>

<style>
.aj-source {
  overflow: hidden;
  height: 100%;
  min-width: 0;
  min-height: 0;
  background: white;
  text-align: left;
}
.aj-source .source-layout {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.aj-source .source-host {
  flex: 1;
  min-height: 0;
}
.aj-source .source-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px;
  border-bottom: 1px solid #dce1e8;
  background: #f8fafc;
  font: 12px/1.5 system-ui;
  color: #687688;
}
.aj-source .source-actions button {
  background: white;
  cursor: pointer;
  border: 1px solid #d6dce5;
  border-radius: 4px;
  padding: 3px 8px;
  color: #263345;
  font: inherit;
  white-space: nowrap;
}
.aj-source .source-actions button:hover {
  color: #087361;
  background: #ddf4ed;
}
.aj-source .source-actions kbd {
  font: inherit;
  white-space: nowrap;
}
.aj-source .cm-editor {
  height: 100%;
  font:
    14px/1.65 Consolas,
    monospace;
}
.aj-source .cm-editor.cm-focused {
  outline: 1px solid #85cbbb;
  outline-offset: -1px;
}
.aj-source .cm-scroller {
  overflow: auto;
}
.aj-source .cm-gutters {
  background: #f4f7fa;
  border-right: 1px solid #dce1e8;
  color: #8491a3;
}
.aj-source .cm-content {
  padding: 10px 0;
}
</style>
