<template>
  <div class="inspect-bar">
    <Button type="text" :aria-expanded="expanded" @click="expanded=!expanded"><SlidersHorizontal/> {{ i18n('menu.inspector', '属性检查器') }} <ChevronDown/></Button>
    <template v-if="expanded">
      <Button type="text" :aria-pressed="!css" @click="css=false">HTML</Button>
      <Button type="text" :aria-pressed="css" @click="css=true">CSS</Button>
      <small v-if="node">&lt;{{ node.localName }}&gt; {{ css?i18n('inspector.inline', '行内样式'):'' }}</small>
      <small v-if="error" class="invalid" role="status">{{ error }}</small>
    </template>
  </div>
  <template v-if="expanded">
    <div v-if="message" class="inspect-hint">{{ message }}</div>
    <template v-else>
      <div class="fields" :key="css?'css':'html'">
        <label v-for="field in fields" :key="field.key" :title="field.readonly?i18n('inspector.readOnly', '请在源码中编辑'):field.label">
          <span>{{ field.label }}</span>
          <EditorInput deferred :aria-label="field.label" :model-value="field.text" :readonly="field.readonly"
            :placeholder="field.present?i18n('inspector.empty', '空值'):'—'" @commit="apply(field.key,$event || null)" />
          <Button type="text" v-if="field.present && !field.readonly" :title="i18n('common.remove', '移除 {name}', { name: field.label })" @click.prevent="apply(field.key,null)"><X/></Button>
        </label>
      </div>
      <form class="add-property" @submit.prevent="apply(name.trim(),value,true)">
        <EditorInput required v-model="name" :placeholder="css?i18n('inspector.styleKey', '样式名，如 border'):i18n('inspector.attrKey', '属性名，如 data-id')" :aria-label="i18n('inspector.name', '属性名')" />
        <EditorInput :required="css" v-model="value" :placeholder="css?i18n('inspector.styleValue', '样式值，如 1px solid teal'):i18n('inspector.value', '属性值')" :aria-label="i18n('inspector.value', '属性值')" />
        <Button type="text" html-type="submit"><Plus/>{{ i18n('common.add', '添加') }}</Button>
      </form>
    </template>
  </template>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import EditorInput from './EditorInput.vue';
import type { Ref, ComputedRef } from 'vue';
import type { Crumb, Adapter } from './types.ts';
import { computed, ref, watch } from 'vue';
import { ChevronDown, Plus, SlidersHorizontal, X } from '@lucide/vue';

const props = defineProps<{

  /** 当前画布元素。 */
  node?: Element;

  /** 从画布根元素到选中元素的路径。 */
  path: Crumb[];

  /** 模板指令与占位符的转换器。 */
  adapter?: Adapter;
}>();

/** 与工作区同步的属性面板展开状态。 */
const expanded = defineModel<boolean>('expanded');
const emit = defineEmits<{ change: [name: string, value: string | null] }>();

interface Field {
  key: string;
  label: string;
  present: boolean;
  text: string;
  readonly?: boolean;
}

/** 切换 HTML 属性与行内 CSS 编辑。 */
const css: Ref<boolean> = ref(false);

/** 待新增的属性或样式名。 */
const name: Ref<string> = ref('');

/** 待新增的属性或样式值。 */
const value: Ref<string> = ref('');

/** 当前属性校验提示。 */
const error: Ref<string> = ref('');

function showError(message: string): void {
  error.value = message;
}

const decode = (text: string): string => props.adapter?.decode(text) ?? text;
const common: Record<string, string[]> = {
  a: ['href', 'target', 'rel'],
  img: ['src', 'alt', 'width', 'height'],
  input: ['type', 'name', 'value', 'placeholder'],
  button: ['type', 'name', 'value'],
  form: ['action', 'method'],
  label: ['for'],
  video: ['src', 'poster'],
  iframe: ['src'],
  textarea: ['name', 'placeholder'],
  select: ['name'],
  option: ['value'],
  source: ['src', 'type'],
};
const quick: string[] = [
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'text-align',
  'width',
  'height',
  'margin',
  'padding',
];

function locked(key: string, raw: string): boolean {
  return (
    decode(key) !== key ||
    decode(raw) !== raw ||
    /^(on.*|srcdoc|contenteditable|data-aj-njk|style)$/i.test(key)
  );
}

/** 此节点不可编辑时显示的原因。 */
const message: ComputedRef<string> = computed(() => {
  const node: Element | undefined = props.path.at(-1)?.node;
  if (!node || node === node.ownerDocument.body) return i18n('inspector.select', '点击画布中的元素，或从 DOM 大纲中选择');
  if (node.closest('[data-aj-njk]')) return i18n('inspector.directive', '双击画布中的模板指令编辑源码');
  if (
    css.value &&
    (!('style' in node) || decode(node.getAttribute('style') || '') !== (node.getAttribute('style') || ''))
  )
    return i18n('inspector.editStyle', '请在源码中编辑此元素的样式');
  return '';
});

/** 当前节点的常用字段和已有属性。 */
const fields: ComputedRef<Field[]> = computed<Field[]>(() => {
  const node: Element | undefined = props.path.at(-1)?.node;
  if (!node || message.value) return [];
  if (css.value) {
    const style: CSSStyleDeclaration = (node as HTMLElement).style;
    return Array.from(new Set([...quick, ...Array.from(style)]), (key) => {
      const raw: string = style.getPropertyValue(key);
      return {
        key,
        label: key,
        present: !!raw,
        text: raw + (style.getPropertyPriority(key) ? ' !important' : ''),
      };
    });
  }
  const attrs: string[] = [
    'id',
    'class',
    ...(common[node.localName] || []),
    'title',
    ...node.getAttributeNames(),
  ];
  return Array.from(new Set(attrs), (key) => {
    const raw: string = node.getAttribute(key) ?? '';
    return {
      key,
      label: decode(key),
      text: decode(raw),
      present: node.hasAttribute(key),
      readonly: locked(key, raw),
    };
  }).filter((field) => field.key !== 'style');
});
watch([() => props.node, css], (): void => {
  name.value = value.value = error.value = '';
});

function apply(key: string, text: string | null, adding = false): void {
  error.value = '';
  const node: Element | undefined = props.node;
  if (!node || message.value) return;
  if (css.value) {
    if (!key.startsWith('--')) key = key.toLowerCase();
    const priority: RegExp = /!\s*important\s*$/i;
    const raw: string | undefined = text?.replace(priority, '').trim();
    if (adding && (node as HTMLElement).style.getPropertyValue(key))
      return showError(i18n('inspector.duplicateStyle', '该样式已存在，请直接修改'));
    if (text !== null && (!raw || !CSS.supports(key, raw))) return showError(i18n('inspector.invalidStyle', '请检查 CSS 属性名和属性值'));
    const style: CSSStyleDeclaration = document.createElement('div').style;
    style.cssText = node.getAttribute('style') || '';
    if (text === null) style.removeProperty(key);
    else style.setProperty(key, raw!, priority.test(text) ? 'important' : '');
    emit('change', 'style', style.cssText || null);
  } else {
    if (node.namespaceURI === 'http://www.w3.org/1999/xhtml') key = key.toLowerCase();
    if (adding && !/^[a-z_:][\w.:-]*$/i.test(key)) return showError(i18n('inspector.invalidName', '请检查 HTML 属性名'));
    if (adding && node.hasAttribute(key)) return showError(i18n('inspector.duplicate', '该属性已存在，请直接修改'));
    if (locked(key, node.getAttribute(key) || '')) return showError(i18n('inspector.useCss', '请使用 CSS 面板或源码编辑'));
    if (
      /^(href|src|xlink:href|action|formaction)$/i.test(key) &&
      /^javascript:/i.test((text || '').replace(/[\s\x00-\x1f]/g, ''))
    )
      return showError(i18n('inspector.link', '请使用普通链接'));
    emit('change', key, text);
  }
  if (adding) name.value = value.value = '';
}
</script>
