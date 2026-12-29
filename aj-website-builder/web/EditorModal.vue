<template>
  <Modal :model-value="true" :title="title" :width="440" transfer footer-hide :mask-closable="false"
    :closable="!busy" role="dialog" aria-modal="true" :aria-label="title" class-name="builder-modal"
    @on-cancel="emit('cancel')">
    <form ref="form" @submit.prevent="!busy && emit('submit')">
      <slot />
      <footer>
        <slot name="footer">
          <Button :disabled="busy" @click="emit('cancel')">{{ i18n('common.cancel', '取消') }}</Button>
          <Button html-type="submit" :type="danger ? 'error' : 'primary'" :loading="busy" :disabled="busy">
            {{ confirmText || i18n('common.ok', '确定') }}
          </Button>
        </slot>
      </footer>
    </form>
  </Modal>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import { nextTick, onMounted, onUnmounted, ref, type Ref } from 'vue';

defineProps<{

  /** 窗口标题与无障碍名称。 */
  title: string;

  /** 正在保存时禁止重复提交和关闭。 */
  busy?: boolean;

  /** 删除、放弃草稿等操作使用警示色。 */
  danger?: boolean;

  /** 主操作按钮文字。 */
  confirmText?: string;
}>();

const emit = defineEmits<{ cancel: []; submit: [] }>();

/** 弹窗表单，用于定位初始焦点。 */
const form: Ref<HTMLFormElement | undefined> = ref<HTMLFormElement>();
const previous: Element | null = document.activeElement;
const app: HTMLElement | null = document.getElementById('app');

onMounted(async (): Promise<void> => {
  if (app) app.inert = true;
  await nextTick();
  form.value?.querySelector<HTMLElement>('[role="switch"], input:not([type="hidden"]):enabled, textarea:enabled, button:enabled')?.focus();
});

onUnmounted((): void => {
  if (app) app.inert = false;
  if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
});
</script>

<style lang="less">
.builder-modal {
  .ivu-modal { max-width: 94vw; }
  .ivu-modal-body { padding: 20px; }
  label { display: block; margin-bottom: 12px; }
  .ivu-input-wrapper, .ivu-select { display: block; margin-top: 5px; }
  p { overflow-wrap: anywhere; }
  [role='alert'] { margin-top: 12px; }
  footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
}
</style>
