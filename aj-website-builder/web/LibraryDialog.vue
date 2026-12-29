<template>
  <EditorModal
    :title="labels[form.action]"
    :busy="busy"
    :danger="removing"
    :confirm-text="removing ? i18n('common.delete', '确认删除') : i18n('common.ok', '确定')"
    @cancel="$emit('cancel')"
    @submit="$emit('submit')"
  >
    <p v-if="removing">
      {{
        i18n(
          'file.removePrompt',
          '确认将「{name}」及其内容移到本地回收目录？相关标签将关闭，未保存的修改会丢失。',
          { name: form.path || form.name + ' · ' + form.id },
        )
      }}
    </p>
    <template v-else-if="form.action.endsWith('Site')">
      <label>
        {{ i18n('site.name', '站点名称') }}
        <EditorInput v-model="form.name" required :maxlength="80" />
      </label>
      <label>
        {{ i18n('site.id', '站点标识') }}
        <EditorInput
          v-model="form.id"
          required
          :disabled="form.action !== 'createSite'"
          :placeholder="i18n('site.example', '例如 studio')"
          :maxlength="64"
        />
      </label>
      <small>{{ i18n('site.idHint', '使用小写英文、数字、短横线或下划线，创建后固定。') }}</small>
    </template>
    <template v-else-if="form.action === 'template' || form.action === 'renameTemplate'">
      <label>
        {{ i18n('template.name', '模板文件名') }}
        <EditorInput
          v-model="form.name"
          required
          :placeholder="i18n('template.example', '例如 article.njk')"
        />
      </label>
      <label v-if="form.action === 'template'">
        {{ i18n('template.preset', '初始内容') }}
        <Select v-model="form.preset" :aria-label="i18n('template.preset', '初始内容')">
          <Option value="layout">{{ i18n('template.layout', '页面布局 · 包含正文区域') }}</Option>
          <Option value="component">{{ i18n('template.component', '公共组件 · 可用 include 引用') }}</Option>
        </Select>
      </label>
      <small>{{ i18n('template.hint', '保存在当前站点的 templates 目录，自动补齐 .njk。') }}</small>
    </template>
    <template v-else>
      <label>
        {{ i18n('file.path', '相对于 pages 的路径') }}
        <EditorInput v-model="form.name" required :placeholder="i18n('file.example', '例如 news/about')" />
      </label>
      <small>
        {{
          i18n(
            'file.pathHint',
            '目录需已存在。名称可用中文、字母、数字、短横线和下划线。页面自动补齐 .html。',
          )
        }}
      </small>
    </template>
    <p role="alert" v-if="error">{{ error }}</p>
  </EditorModal>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import { computed } from 'vue';
import EditorInput from './EditorInput.vue';
import EditorModal from './EditorModal.vue';
import type { LibraryForm } from './types.ts';

const props = defineProps<{
  /** 本次文件或站点操作的表单。 */
  form: LibraryForm;

  /** 文件操作进行中。 */
  busy: boolean;

  /** 操作失败时的提示。 */
  error: string;
}>();

defineEmits<{ cancel: []; submit: [] }>();

const labels = computed<Record<LibraryForm['action'], string>>(() => ({
  template: i18n('template.create', '新建模板'),
  renameTemplate: i18n('template.rename', '重命名模板'),
  createSite: i18n('site.create', '新建站点'),
  updateSite: i18n('site.edit', '站点设置'),
  deleteSite: i18n('site.delete', '删除站点'),
  page: i18n('file.newPage', '新建页面'),
  folder: i18n('file.newFolder', '新建文件夹'),
  move: i18n('file.move', '重命名或移动'),
  delete: i18n('file.delete', '删除文件或目录'),
}));

const removing: boolean = props.form.action.startsWith('delete');
</script>
