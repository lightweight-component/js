<template>
  <EditorModal :title="i18n('menu.options', '选项')" @cancel="emit('close')" @submit="emit('close')">
    <div class="option-row">
      <Languages />
      <b>{{ i18n('options.language', '界面语言') }}</b>
      <Select v-model="locale" :aria-label="i18n('options.language', '界面语言')">
        <Option value="zh-CN">简体中文</Option>
        <Option value="zh-TW">正體中文</Option>
        <Option value="en-US">English</Option>
      </Select>
    </div>
    <div class="option-row">
      <Moon />
      <div>
        <b>{{ i18n('options.dark', '暗黑模式') }}</b>
        <small>{{ i18n('options.darkHint', '仅改变工作台配色，网页保持原样。') }}</small>
      </div>
      <iSwitch
        v-model="darkMode"
        role="switch"
        :aria-label="i18n('options.dark', '暗黑模式')"
        :aria-checked="darkMode"
        true-color="#087361"
      />
    </div>
    <div class="option-row">
      <PanelsTopLeft />
      <div>
        <b>{{ i18n('options.layout', '面板布局') }}</b>
        <small role="status">{{
          restored
            ? i18n('options.restored', '已恢复默认布局。')
            : i18n('options.layoutHint', '重置分隔条位置和面板展开状态。')
        }}</small>
      </div>
      <Button @click="restoreLayout">{{ i18n('options.reset', '恢复默认布局') }}</Button>
    </div>
    <template #footer>
      <Button type="primary" html-type="submit">{{ i18n('common.done', '完成') }}</Button>
    </template>
  </EditorModal>
</template>

<script setup lang="ts">
import { i18n, locale } from './i18n/index.ts';
import { ref, type Ref } from 'vue';
import { Languages, Moon, PanelsTopLeft } from '@lucide/vue';
import EditorModal from './EditorModal.vue';

/** 工作台配色，切换后立即生效。 */
const darkMode = defineModel<boolean>('darkMode', { required: true });

/** 本次打开弹窗后是否已恢复布局。 */
const restored: Ref<boolean> = ref(false);

const emit = defineEmits<{ close: []; reset: [] }>();

function restoreLayout(): void {
  emit('reset');
  restored.value = true;
}
</script>

<style scoped lang="less">
.option-row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 6px 0 14px;
  & + & {
    border-top: 1px solid var(--line);
    padding: 16px 0 6px;
  }
  .ivu-select {
    width: 138px;
    margin-top: 0;
  }
  svg {
    color: var(--accent);
  }
  small {
    display: block;
    margin-top: 4px;
    color: var(--muted);
  }
}
</style>
