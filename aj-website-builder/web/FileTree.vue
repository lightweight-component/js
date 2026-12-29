<template>
  <Tree class="site-tree" :data="data" :select-node="false" @on-toggle-expand="remember">
    <template #title="{data:node}">
      <div class="file" :class="{active:!node.folder && active===node.path}">
        <Button type="text" :title="node.path || node.title" :aria-expanded="node.folder?node.expand:undefined" @click.stop="activate(node)">
          <component v-if="node.folder" :is="node.expand?FolderOpen:Folder" class="folder-icon"/>
          <FileCode v-else :class="node.template || node.script?'templates':'pages'"/>
          <span>{{ node.title }}</span>
        </Button>
        <div v-if="!node.script && node.path!=='index.html'" class="actions" :class="{permanent:node.folder && !node.path}" @click.stop>
          <template v-if="node.folder && node.path===null">
            <Button type="text" :title="i18n('template.create', '新建模板')" @click="emit('ask','template')"><Plus/></Button>
          </template>
          <template v-else-if="node.template">
            <Button type="text" :title="i18n('file.renameItem', '重命名 {name}', { name: node.title })" @click="emit('ask','renameTemplate',node.path)"><Pencil/></Button>
            <Button type="text" :title="i18n('common.deleteItem', '删除 {name}', { name: node.title })" @click="emit('ask','delete',node.path)"><Trash2/></Button>
          </template>
          <template v-else>
            <template v-if="node.folder">
              <Button type="text" :title="node.path?i18n('file.childPage', '新建子页面'):i18n('file.newPage', '新建页面')" @click="emit('ask','page',node.path)"><FilePlus2/></Button>
              <Button type="text" :title="node.path?i18n('file.childFolder', '新建子文件夹'):i18n('file.newFolder', '新建文件夹')" @click="emit('ask','folder',node.path)"><FolderPlus/></Button>
              <Button type="text" v-if="!node.path" :title="i18n('file.refresh', '刷新文件树')" @click="emit('refresh')"><RefreshCw/></Button>
            </template>
            <template v-if="node.path">
              <Button type="text" :title="node.folder?i18n('file.moveFolder', '重命名或移动文件夹'):i18n('file.movePage', '重命名或移动页面')" @click="emit('ask','move',node.path)"><Pencil/></Button>
              <Button type="text" :title="node.folder?i18n('file.deleteFolder', '删除文件夹'):i18n('file.deletePage', '删除页面')" @click="emit('ask','delete',node.path)"><Trash2/></Button>
            </template>
          </template>
        </div>
      </div>
    </template>
  </Tree>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import type { ComputedRef } from 'vue';
import type { PageNode, Action } from './types.ts';
import { computed, reactive } from 'vue';
import {
  FileCode,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from '@lucide/vue';

const props = defineProps<{

  /** 页面文件和子目录。 */
  nodes: PageNode[];

  /** 站点模板文件名。 */
  templates: string[];

  /** 当前文档路径。 */
  active?: string | null;
}>();
const emit = defineEmits<{
  open: [path: string | null];
  ask: [action: Action, path?: string];
  refresh: [];
}>();

interface FileRow {
  title: string;
  path: string | null;
  folder?: boolean;
  template?: boolean;
  script?: boolean;
  expand?: boolean;
  children: FileRow[];
}

/** 记录手动收起的目录，刷新文件列表时沿用。 */
const collapsed: Set<string | null> = reactive(new Set<string | null>());

function folder(title: string, path: string | null, children: FileRow[]): FileRow {
  return { title, path, children, folder: true, expand: !collapsed.has(path) };
}

function page(node: PageNode): FileRow {
  return node.children
    ? folder(node.name, node.path, node.children.map(page))
    : { title: node.name, path: node.path, children: [] };
}

/** 合并页面、模板和只读脚本，供 iView Tree 展示。 */
const data: ComputedRef<FileRow[]> = computed<FileRow[]>(() => [
  folder('pages', '', props.nodes.map(page)),
  folder(
    'templates',
    null,
    props.templates.map((name) => ({ title: name, path: name, template: true, children: [] }))
  ),
  { title: 'index.ts', path: null, script: true, children: [] },
]);

function remember(node: FileRow): void {
  if (node.expand) collapsed.delete(node.path);
  else collapsed.add(node.path);
}

function activate(node: FileRow): void {
  if (!node.folder) return emit('open', node.path);
  node.expand = !node.expand;
  remember(node);
}
</script>
