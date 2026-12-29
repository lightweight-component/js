<template>
  <header>
    <b class="brand">AJ</b><strong>Website Builder</strong>
    <div class="menubar" :class="{mobileMenu}">
      <Button type="text" class="compact" :title="i18n('menu.main', '主菜单')" :aria-expanded="mobileMenu" @click="mobileMenu ? closeMenu() : mobileMenu=true"><Menu/></Button>
      <div class="menu-list">
        <div v-for="{id: menuId, label: title, items} in menus" :key="menuId" class="menu">
          <Button type="text" :aria-expanded="menu===menuId" @click="menu=menu===menuId?'':menuId">{{ title }}</Button>
          <div v-if="menu===menuId" class="popup">
            <Button type="text" v-for="[label,action,enabled] in items" :key="label" :disabled="!action || enabled===false"
              @mousedown.prevent @click="closeMenu(); action?.()">
              {{ label }}<small v-if="!action">{{ i18n('common.pending', '待接入') }}</small>
            </Button>
          </div>
        </div>
      </div>
    </div>
    <span class="status" role="status">
      <CircleCheck v-if="current && !dirty"/>{{ statusText }}
    </span>
    <Button
      type="primary"
      size="small"
      custom-icon="fa fa-save"
      :title="i18n('menu.save', '保存当前文件和站点样式') + ' · Ctrl / ⌘ + S'"
      :disabled="!dirty || busy || scriptActive"
      @click="save"
    >
      {{ i18n('common.save', '保存') }}
    </Button>
  </header>
  <OptionsDialog v-if="optionsOpen" v-model:dark-mode="darkMode" @reset="resetLayout" @close="optionsOpen=false"/>
  <LibraryDialog v-if="dialog" :form="dialog" :busy="busy" :error="error" @cancel="dialog=null;error=''" @submit="applyDialog"/>
  <div role="alert" v-if="error && !dialog">{{ error }} <Button type="text" v-if="!current" @click="load">{{ i18n('common.retry', '重试') }}</Button><Button type="text" v-else @click="error=''">{{ i18n('common.close', '关闭') }}</Button></div>
  <EditorModal v-if="tokenDialog" :title="i18n('template.edit', '编辑模板指令')" :confirm-text="i18n('common.apply', '应用')" @cancel="tokenDialog=false" @submit="applyToken">
    <EditorInput multiline :aria-label="i18n('template.source', '指令源码')" v-model="expression" required :rows="7" />
  </EditorModal>
  <EditorModal v-if="confirmation" :title="i18n('common.confirm', '确认操作')" :confirm-text="confirmation.action" danger
    @cancel="answerConfirmation(false)" @submit="answerConfirmation(true)">
    <p>{{ confirmation.message }}</p>
  </EditorModal>
  <main>
    <Split v-model="sidebarWidth" @on-move-end="saveLayout" mode="horizontal" min="200px" :max="0.6"
      class="editor-split" :class="{ collapsed: !left }">
      <template #left>
        <Files v-show="left" v-model:file-ratio="fileRatio" @resized="saveLayout"
          :templates="templateNames" :path="path" :adapter="adapter" :script-active="scriptActive" :outline="outline" :active="current?.path"
          :sites="sites" :id="id" :tree="tree" :busy="busy" @site="switchSite" @refresh="refresh" @ask="ask"
          @open="openFile" @select="jump" @hide="toggleLeft"/>
      </template>
      <template #right>
        <div ref="toolsLayout" class="tools-layout">
          <Split v-model="toolsSplit" @on-move-end="saveLayout" mode="horizontal" min="280px" max="220px"
            class="tools-split" :class="{ collapsed: !right }">
            <template #left>
              <section class="workspace">
                <div class="tabs">
                  <Button type="text" v-if="!left" :title="i18n('menu.files', '站点文件')" @click="toggleLeft"><PanelLeft/></Button>
                  <div v-for="doc in tabs" :key="doc.path" class="doc-tab" :class="{selected:!scriptActive && current===doc}">
                    <Button type="text" :aria-pressed="!scriptActive && current===doc" :title="doc.path" @click="openFile(doc.path)"><FileCode :class="doc.template?'templates':'pages'"/>{{ doc.path }}{{ changed(doc) ? ' •' : '' }}</Button>
                    <Button type="text" v-if="doc.path!=='index.html'" :title="i18n('editor.closeFile', '关闭 {path}', { path: doc.path })" @click="close(doc)"><X/></Button>
                  </div>
                  <Button type="text" v-if="scriptOpen" :aria-pressed="scriptActive" @click="openFile(null)"><FileCode class="templates"/>index.ts</Button>
                  <Button type="text" v-if="scriptOpen" :title="i18n('editor.closeScript', '关闭构建脚本')" @click="scriptOpen=false; openFile()"><X/></Button>
                  <span class="spacer"></span>
                  <Button type="text" :title="i18n('menu.inspector', '属性检查器')" @click="bottom=!bottom"><PanelBottom/></Button>
                  <Button type="text" v-if="!right" :title="i18n('menu.tools', '插入与 CSS')" @click="toggleRight"><PanelRight/></Button>
                </div>
                <nav v-show="!scriptActive">
                  <Button type="text" v-for="[name,icon,label] in modes" :key="name" :aria-pressed="mode===name" :disabled="!editor" @click="view(name)">
                    <component :is="icon"/>{{ label }}
                  </Button>
                  <span class="spacer"></span>
                  <label v-if="current?.template" class="layout-select">{{ i18n('editor.previewPage', '预览页面') }}
                    <Select transfer size="small" :aria-label="i18n('editor.previewPage', '预览页面')" :model-value="previewPath" @on-change="previewChoice=$event">
                      <Option v-for="name in pageNames" :key="name" :value="name">{{ name }}</Option>
                    </Select>
                  </label>
                  <label v-else-if="current" class="layout-select">{{ i18n('editor.pageLayout', '页面模板') }}
                    <Select :key="locale" transfer size="small" :aria-label="i18n('editor.pageLayout', '页面模板')" :model-value="current.layout || defaultLayout"
                      @on-change="current.layout=$event===defaultLayout?'':$event">
                      <Option :value="defaultLayout">{{ i18n('editor.defaultLayout', '默认页面') }}</Option>
                      <Option v-for="name in layoutNames" :key="name" :value="name">{{ name }}</Option>
                    </Select>
                  </label>
                  <Button type="text" :title="i18n('editor.undo', '撤销操作')" :disabled="!editable" @mousedown.prevent @click="command('undo')"><Undo2/></Button>
                  <Button type="text" :title="i18n('editor.redo', '重做操作')" :disabled="!editable" @mousedown.prevent @click="command('redo')"><Redo2/></Button>
                </nav>
                <div ref="canvasLayout" class="canvas-layout">
                  <Split v-model="canvasSplit" @on-move-end="saveLayout" mode="vertical" min="150px" max="110px"
                    class="canvas-split" :class="{ collapsed: !designing || !bottom }">
                    <template #top>
                      <div class="canvas" :class="{split:mode==='split',code:mode==='code'}">
                        <HtmlEditor v-if="current" :key="id+'/'+current.path" v-show="!scriptActive && mode!=='preview'" ref="editor" :design-adapter="adapter" v-model="html" @ready="ready"/>
                        <template v-if="mode==='preview' && !scriptActive">
                          <pre v-if="problem" role="alert">{{ problem }}</pre>
                          <iframe v-else :title="i18n('editor.previewTitle', '页面预览')" sandbox="" :srcdoc="withStyles(output,sheets)"></iframe>
                        </template>
                        <SourceEditor v-if="scriptActive" readonly language="typescript" :model-value="templateCode"/>
                      </div>
                      <div class="path">
                        <template v-if="designing">
                          <template v-for="(item,i) in path" :key="i">
                            <ChevronRight v-if="i"/><Button type="text" @click="jump(item.node)">&lt;{{ item.name }}&gt;</Button>
                          </template>
                        </template>
                        <span v-else>{{ scriptActive ? 'templates / index.ts · ' + i18n('editor.readOnly', '只读') : (current?.template?'templates / ':'pages / ')+(current?.path || '') }}</span>
                        <span class="spacer"></span><Monitor/> {{ scriptActive ? 'TypeScript' : current?.template ? 'Nunjucks' : 'HTML' }}　UTF-8
                      </div>
                    </template>
                    <template #bottom>
                      <section v-if="designing" class="inspector">
                        <Inspector :path="path" :node="selected" :adapter="adapter" v-model:expanded="bottom" @change="change"/>
                      </section>
                    </template>
                  </Split>
                </div>
              </section>
            </template>
            <template #right>
              <Tools v-show="right" :template="current?.template && !scriptActive" :templates="templateNames.filter(n=>n!==current?.path)" :can-insert="editable" @insert="insert" @hide="toggleRight">
                <CssDesigner :key="id" :sheets="sheets" :busy="busy" :path="designing ? path : []"
                  :styles="designing ? styles : {}" @manage="manageStyle" @save="saveStyles"/>
              </Tools>
            </template>
          </Split>
        </div>
      </template>
    </Split>
  </main>
</template>

<script setup lang="ts">
import { i18n, locale } from './i18n/index.ts';
import { oneDark } from '@codemirror/theme-one-dark';
import { useEditorLayout } from './use-editor-layout.ts';
import { usePanelSplit } from './use-panel-split.ts';
import EditorInput from './EditorInput.vue';
import EditorModal from './EditorModal.vue';
import { confirmation, answerConfirmation } from './confirmation.ts';
import type { Ref, ComputedRef } from 'vue';
import type { Action, Adapter, EditorHandle, Mode, PageNode } from './types.ts';
import { computed, provide, watch, nextTick, onMounted, onUnmounted, ref } from 'vue';
import {
  Code,
  Columns2,
  PenTool,
  Eye,
  Undo2,
  Redo2,
  FileCode,
  X,
  ChevronRight,
  ChevronDown,
  PanelLeft,
  PanelRight,
  PanelBottom,
  SlidersHorizontal,
  CircleCheck,
  Monitor,
  Menu,
} from '@lucide/vue';
import HtmlEditor from './html-editor/HtmlEditor.vue';
import { pageStyle, withStyles } from '../render.ts';
import templateCode from '../templates/index.ts?raw';
import Files from './Files.vue';
import Inspector from './Inspector.vue';
import CssDesigner from './CssDesigner.vue';
import Tools from './Tools.vue';
import { useInspector } from './use-inspector.ts';
import templateStyle from './styles/template.less?inline';
import { createTemplateAdapter } from './template-adapter.ts';
import { usePreview } from './use-preview.ts';
import { useLibrary, changed } from './use-library.ts';
import OptionsDialog from './OptionsDialog.vue';
import LibraryDialog from './LibraryDialog.vue';
import SourceEditor from './html-editor/SourceEditor.vue';

const {
  sheets,
  manageStyle,
  saveStyles,
  templates,
  sites,
  id,
  tree,
  site,
  tabs,
  current,
  html,
  dirty,
  pending,
  busy,
  error,
  dialog,
  load,
  reload,
  save,
  close,
  ask,
  submit,
  open,
  select,
  refresh,
} = useLibrary();

/** 顶栏的当前文档保存状态。 */
const statusText: ComputedRef<string> = computed(() => {
  if (busy.value) return i18n('editor.busy', '处理中…');
  if (dirty.value) return i18n('editor.unsaved', '未保存');
  return current.value ? i18n('editor.saved', '已保存') : i18n('editor.unloaded', '未加载');
});

// iView 将空字符串视为未选择，使用不可能是模板文件名的选项值。
const defaultLayout: string = ':default';

/** 当前 HTML 编辑器实例，切换文档时重新挂载。 */
const editor: Ref<EditorHandle | undefined> = ref<EditorHandle>();

/** 当前站点可用的模板名。 */
const templateNames: ComputedRef<string[]> = computed(() => Object.keys(templates.value));

/** 可用作页面布局的模板及当前绑定项。 */
const layoutNames: ComputedRef<string[]> = computed(() =>
  templateNames.value.filter(
    (name) =>
      name === current.value?.layout || /\{\{-?\s*content\b|\{%-?\s*extends\b/.test(templates.value[name])
  )
);

/** 每个 Nunjucks 文档使用独立的指令映射。 */
const adapter: ComputedRef<Adapter | undefined> = computed(() =>
  current.value?.template ? createTemplateAdapter() : undefined
);

/** 上一次为模板预览选择的页面。 */
const previewChoice: Ref<string> = ref('index.html');

function pages(nodes: PageNode[]): string[] {
  return nodes.flatMap((node) => (node.children ? pages(node.children) : [node.path]));
}

/** 将页面树展平为预览页面候选路径。 */
const pageNames: ComputedRef<string[]> = computed(() => pages(tree.value));

/** 所选页面不可用时退回站点首页。 */
const previewPath: ComputedRef<string> = computed(() =>
  pageNames.value.includes(previewChoice.value) ? previewChoice.value : 'index.html'
);

/** 模板指令编辑弹窗。 */
const tokenDialog: Ref<boolean> = ref(false);

/** 正在编辑的 Nunjucks 指令源码。 */
const expression: Ref<string> = ref('');
let selectedToken: Element | null = null;

function editToken(event: MouseEvent): void {
  const token: Element | null = (event.target as Element).closest('[data-aj-njk]');
  const code: string | null | undefined = token && adapter.value?.original(token);
  if (!code || !token) return;
  selectedToken = token;
  expression.value = code;
  tokenDialog.value = true;
}

function applyToken(): void {
  if (!selectedToken || !adapter.value || !editor.value) return;
  const range: { from: number; to: number } | null = adapter.value.position(
    selectedToken,
    editor.value.source.replace(/\r\n/g, '\n')
  );
  tokenDialog.value = false;
  if (!range) {
    error.value = i18n('template.position', '无法确定指令位置，请在源码视图编辑');
    return;
  }
  editor.value!.$refs.code.replaceRange(range.from, range.to, expression.value);
  selectedToken = null;
}

function insertVisual(snippet: string): void {
  const { iframeEl, iframeDoc } = editor.value!;
  iframeEl.focus();
  const design: string = adapter.value?.fragment(snippet, iframeDoc) ?? snippet;
  iframeDoc.execCommand('insertHTML', false, design);
}

async function shortcut(event: KeyboardEvent): Promise<void> {
  if (optionsOpen.value || dialog.value || tokenDialog.value || confirmation.value) return;
  if (event.key === 'Escape') closeMenu();
  if (
    (event.ctrlKey || event.metaKey) &&
    designing.value &&
    !sourceActive() &&
    !(event.target as Element).closest?.('input,textarea,select') &&
    ['z', 'y'].includes(event.key.toLowerCase())
  ) {
    if (history(event.shiftKey || event.key.toLowerCase() === 'y' ? 'redo' : 'undo')) event.preventDefault();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    if ((event.target as Element).closest?.('.inspector,.designer')) {
      (event.target as HTMLElement).blur();
      await nextTick();
    }
    if (!scriptActive.value) save();
  }
}

let canvasStyles: HTMLStyleElement[] = [];

function applyStyles(doc?: Document): void {
  if (!doc?.defaultView) return;
  for (const style of canvasStyles) style.remove();
  canvasStyles = sheets.value.map((sheet) => {
    const style: HTMLStyleElement = doc.createElement('style');
    style.textContent = sheet.body;
    doc.head.append(style);
    return style;
  });
}
watch(
  sheets,
  (): void => {
    applyStyles(editor.value?.iframeDoc);
    if (selected.value) inspect(selected.value);
  },
  { deep: true }
);

function ready(doc: Document): void {
  const style: HTMLStyleElement = doc.createElement('style');
  style.textContent = pageStyle + (adapter.value ? templateStyle : '');
  if (adapter.value) doc.addEventListener('dblclick', editToken);
  doc.head.append(style);
  editor.value!.isShowCode = mode.value === 'code';
  applyStyles(doc);
  attach(doc);
  doc.addEventListener('keydown', shortcut);
  doc.addEventListener('mousedown', closeMenu);
}

function warn(event: BeforeUnloadEvent): void {
  if (pending.value) event.preventDefault();
}

onMounted((): void => {
  document.addEventListener('mousedown', outsideMenu);
  load();
  window.addEventListener('resize', updateWidth);
  window.addEventListener('keydown', shortcut);
  window.addEventListener('beforeunload', warn);
});
onUnmounted((): void => {
  document.removeEventListener('mousedown', outsideMenu);
  window.removeEventListener('resize', updateWidth);
  window.removeEventListener('keydown', shortcut);
  window.removeEventListener('beforeunload', warn);
});
const { outline, path, selected, styles, inspect, attach, change, history } = useInspector(
  html,
  adapter,
  editor
);

/** 构建脚本标签是否已打开。 */
const scriptOpen: Ref<boolean> = ref(false);

/** 当前是否显示只读构建脚本。 */
const scriptActive: Ref<boolean> = ref(false);

/** 当前编辑或预览模式。 */
const mode: Ref<Mode> = ref<Mode>('design');
const { output, problem } = usePreview(mode, current, tabs, site, templates, previewPath);

/** 视图 ID 用于逻辑判断，菜单和工具栏共用显示名称。 */
const modes = computed<[Mode, typeof Code, string][]>(() => [
  ['code', Code, i18n('editor.code', '代码')],
  ['split', Columns2, i18n('editor.split', '拆分')],
  ['design', PenTool, i18n('editor.design', '设计')],
  ['preview', Eye, i18n('editor.preview', '预览')],
]);

/** 当前文档是否可接收编辑操作。 */
const editable: ComputedRef<boolean> = computed(
  () => !!editor.value && !scriptActive.value && mode.value !== 'preview'
);

/** 设计画布是否可见并允许检查元素。 */
const designing: ComputedRef<boolean> = computed(() => editable.value && mode.value !== 'code');

/** 窗口缩小时为正文和右侧工具保留空间。 */
const viewportWidth: Ref<number> = ref(window.innerWidth);

function updateWidth(): void {
  viewportWidth.value = window.innerWidth;
}

/** 四个分隔位置和三个面板的展开状态。 */
const { left, right, bottom, leftWidth, fileRatio, toolsWidth, inspectorHeight, saveLayout, resetLayout } =
  useEditorLayout();

/** iView Split 使用带 px 单位的字符串表示固定宽度。 */
const sidebarWidth = computed<string>({
  get: (): string => Math.min(leftWidth.value, viewportWidth.value * 0.4) + 'px',
  set: (width: string): void => {
    leftWidth.value = parseFloat(width);
  },
});

/** 右侧工具面板的容器与正文宽度比例。 */
const { container: toolsLayout, ratio: toolsSplit } = usePanelSplit('width', toolsWidth, 280, () => right.value ? null : 0);

/** 底部属性面板收起时仅保留标题栏，非设计模式下完全隐藏。 */
const { container: canvasLayout, ratio: canvasSplit } = usePanelSplit('height', inspectorHeight, 150, () => {
  if (!designing.value) return 0;
  return bottom.value ? null : 38;
});

/** 当前展开的顶层菜单名称。 */
const menu: Ref<string> = ref('');

/** 窄屏下主菜单的展开状态。 */
const mobileMenu: Ref<boolean> = ref(false);

async function openFile(path?: string | null): Promise<void> {
  if (path === null) scriptOpen.value = true;
  else if (path) await open(path);
  scriptActive.value = path === null;
  if (path?.endsWith('.njk') && mode.value === 'preview') view('design');
  if (window.innerWidth < 840) left.value = false;
}

async function switchSite(key: string): Promise<void> {
  await select(key);
  if (id.value !== key) return;
  scriptActive.value = false;
  scriptOpen.value = false;
}

async function applyDialog(): Promise<void> {
  const action: Action = dialog.value!.action;
  await submit();
  if (!dialog.value && action === 'template' && mode.value === 'preview') view('design');
  if (!dialog.value && action !== 'updateSite') scriptActive.value = false;
}

function view(name: Mode): void {
  scriptActive.value = false;
  mode.value = name;
  editor.value!.isShowCode = name === 'code';
}

async function jump(node: Element): Promise<void> {
  if (!designing.value) view('design');
  if (window.innerWidth < 840) left.value = false;
  await nextTick();
  node.scrollIntoView({ block: 'center' });
  inspect(node);
}

function sourceActive(): boolean {
  return mode.value === 'code' || (mode.value === 'split' && editor.value!.$refs.code.focused());
}

function command(name: string): void {
  if (sourceActive() && ['undo', 'redo'].includes(name)) return editor.value!.$refs.code.history(name);
  if (['undo', 'redo'].includes(name) && history(name)) return;
  editor.value!.iframeEl.focus();
  editor.value!.format(name);
}

function insert(snippet: string): void {
  if (sourceActive()) editor.value!.$refs.code.insert(snippet);
  else insertVisual(snippet);
}

function closeMenu(): void {
  menu.value = '';
  mobileMenu.value = false;
}

function outsideMenu(event: MouseEvent): void {
  if (!(event.target as Element).closest('.menubar')) closeMenu();
}

function toggleLeft(): void {
  left.value = !left.value;
  if (window.innerWidth < 760) right.value = false;
}

function toggleRight(): void {
  right.value = !right.value;
  if (window.innerWidth < 760) left.value = false;
}

/** 是否显示编辑器选项弹窗。 */
const optionsOpen: Ref<boolean> = ref(false);

const themeKey: string = 'aj-builder.theme';

/** 工作台主题仅保存在当前浏览器，与站点文件无关。 */
const darkMode: Ref<boolean> = ref(localStorage.getItem(themeKey) === 'dark');

provide('aj-source-theme', computed(() => darkMode.value ? oneDark : []));

watch(darkMode, (dark): void => {
  document.documentElement.classList.toggle('builder-dark', dark);
}, { immediate: true });

watch(darkMode, (dark): void => {
  localStorage.setItem(themeKey, dark ? 'dark' : 'light');
});

type MenuItem = [label: string, action?: () => unknown, enabled?: boolean];

/** 根据当前文档和保存状态生成菜单及可用操作。 */
const menus = computed<{ id: string; label: string; items: MenuItem[] }[]>(() => [
  {
    id: 'file',
    label: i18n('menu.file', '文件'),
    items: [
      [i18n('menu.save', '保存当前文件和站点样式'), save, dirty.value && !busy.value && !scriptActive.value],
      [i18n('menu.reload', '从磁盘重新载入'), reload, !!current.value && !scriptActive.value],
      [i18n('template.create', '新建模板'), () => ask('template')],
      [i18n('menu.script', '查看构建脚本'), () => openFile(null)],
      [i18n('file.newPage', '新建页面'), () => ask('page')],
      [i18n('file.newFolder', '新建文件夹'), () => ask('folder')],
    ],
  },
  {
    id: 'edit',
    label: i18n('menu.edit', '编辑'),
    items: [
      [i18n('common.undo', '撤销'), () => command('undo'), editable.value],
      [i18n('common.redo', '重做'), () => command('redo'), editable.value],
      [i18n('menu.options', '选项'), () => (optionsOpen.value = true)],
    ],
  },
  {
    id: 'view',
    label: i18n('menu.view', '查看'),
    items: modes.value.map(([name, , label]) => [label, () => view(name), !!editor.value]),
  },
  {
    id: 'insert',
    label: i18n('menu.insert', '插入'),
    items: [
      [
        i18n('menu.openInsert', '打开插入面板'),
        (): void => {
          if (!right.value) toggleRight();
        },
      ],
      [i18n('site.name', '站点名称'), () => insert('{{ site.name }}'), current.value?.template && editable.value],
    ],
  },
  {
    id: 'format',
    label: i18n('menu.format', '格式'),
    items: [
      [i18n('menu.bold', '加粗'), () => command('bold'), designing.value],
      [i18n('menu.italic', '斜体'), () => command('italic'), designing.value],
      [i18n('menu.underline', '下划线'), () => command('underline'), designing.value],
    ],
  },
  {
    id: 'site',
    label: i18n('menu.site', '站点'),
    items: [
      [i18n('site.create', '新建站点'), () => ask('createSite')],
      [i18n('site.edit', '站点设置'), () => ask('updateSite')],
      [i18n('site.delete', '删除站点'), () => ask('deleteSite'), id.value !== 'default'],
      [i18n('menu.build', '构建站点')],
      [i18n('menu.publish', '发布站点')],
    ],
  },
  {
    id: 'window',
    label: i18n('menu.window', '窗口'),
    items: [
      [i18n('menu.files', '站点文件'), toggleLeft],
      [i18n('menu.tools', '插入与 CSS'), toggleRight],
      [i18n('menu.inspector', '属性检查器'), () => (bottom.value = !bottom.value)],
    ],
  },
]);
</script>
