<template>
  <Input v-field v-bind="$attrs" :model-value="draft" :type="multiline ? 'textarea' : 'text'"
    @update:model-value="change" @on-blur="commit" @on-keydown="keydown" />
</template>

<script setup lang="ts">
import { nextTick, ref, watch, type Ref, type ObjectDirective } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<{

  /** 当前字段值。 */
  modelValue: string;

  /** 真实输入框的无障碍名称。 */
  ariaLabel?: string;

  /** 交给浏览器执行必填校验。 */
  required?: boolean;

  /** 原生输入建议列表的 ID。 */
  list?: string;

  /** 源码等多行内容使用文本域。 */
  multiline?: boolean;

  /** 属性编辑在失焦或回车时提交，Esc 取消。 */
  deferred?: boolean;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: string]; commit: [value: string] }>();

/** 暂存输入法和属性编辑期间未提交的文本。 */
const draft: Ref<string> = ref(props.modelValue);

watch(() => props.modelValue, (value): void => {
  draft.value = value;
});

// iView 将额外属性放在包装层，表单校验和读屏名称需要绑定到内部控件。
function syncField(root: HTMLElement): void {
  const field: HTMLInputElement | HTMLTextAreaElement | null = root.querySelector('input, textarea');
  if (!field) return;
  field.required = !!props.required;
  if (props.ariaLabel) field.setAttribute('aria-label', props.ariaLabel);
  else field.removeAttribute('aria-label');
  if (props.list) field.setAttribute('list', props.list);
  else field.removeAttribute('list');
}

const vField: ObjectDirective<HTMLElement> = { mounted: syncField, updated: syncField };

function change(value: string): void {
  draft.value = value;
  if (!props.deferred) emit('update:modelValue', value);
}

async function commit(): Promise<void> {
  if (!props.deferred || draft.value === props.modelValue) return;
  emit('commit', draft.value);
  await nextTick();
  draft.value = props.modelValue;
}

function keydown(event: KeyboardEvent): void {
  if (!props.deferred || event.isComposing) return;
  if (event.key === 'Escape') draft.value = props.modelValue;
  else if (event.key !== 'Enter' || props.multiline) return;
  event.preventDefault();
  (event.target as HTMLElement).blur();
}
</script>
