<template>
  <aside class="files">
    <Split v-model="fileRatio" mode="vertical" :min="0.35" :max="0.18" @on-move-end="emit('resized')">
      <template #top>
        <div class="panel-title">{{ i18n('menu.files', '站点文件') }} <Button type="text" :title="i18n('file.collapse', '收起文件面板')" @click="emit('hide')"><PanelLeftClose/></Button></div>
        <div class="site">
          <Globe/>
          <Select transfer :aria-label="i18n('site.switch', '切换站点')" v-model="selectedSite" :disabled="busy" @on-change="emit('site',$event)">
            <Option v-for="s in sites" :key="s.id" :value="s.id">{{ s.name }} · {{ s.id }}</Option>
          </Select>
        </div>
        <div class="site-actions">
          <Button type="text" :title="i18n('site.create', '新建站点')" @click="emit('ask','createSite')"><Plus/>{{ i18n('site.create', '新建站点') }}</Button>
          <Button type="text" :title="i18n('site.edit', '站点设置')" @click="emit('ask','updateSite')"><Pencil/></Button>
          <Button type="text" :title="i18n('site.delete', '删除站点')" :disabled="id==='default'" @click="emit('ask','deleteSite')"><Trash2/></Button>
        </div>
        <div class="tree">
          <FileTree :key="id" :nodes="tree" :templates="templates" :active="scriptActive?null:active"
            @open="emit('open',$event)" @ask="(action, path)=>emit('ask',action,path)" @refresh="emit('refresh')"/>
        </div>
      </template>
      <template #bottom>
        <div class="panel-title outline-tabs"><ListTree/>
          <Button type="text" :aria-pressed="!dom" @click="dom=false">{{ i18n('outline.document', '文档大纲') }}</Button>
          <Button type="text" :aria-pressed="dom" @click="dom=true">{{ i18n('outline.dom', 'DOM 大纲') }}</Button>
        </div>
        <div v-if="scriptActive || !active" class="outline"><p>{{ i18n('outline.open', '请打开页面或模板') }}</p></div>
        <DomTree v-else-if="dom" :path="path" :adapter="adapter" @select="emit('select',$event)"/>
        <div v-else class="outline" role="region" :aria-label="i18n('outline.document', '文档大纲')">
          <Button type="text" v-for="(item,i) in outline" :key="i" @click="emit('select',item.node)">
            <code>{{ item.tag }}</code><span>{{ item.text }}</span>
          </Button>
          <p v-if="!outline.length">{{ i18n('outline.empty', '暂无标题') }}</p>
        </div>
      </template>
    </Split>
  </aside>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import type { Ref } from 'vue';
import type { Action, OutlineItem, Site, PageNode, Crumb, Adapter } from './types.ts';
import { Globe, ListTree, PanelLeftClose, Plus, Pencil, Trash2 } from '@lucide/vue';
import FileTree from './FileTree.vue';
import DomTree from './DomTree.vue';
import { ref, watch } from 'vue';

/** 站点文件区占左栏高度的比例，切换大纲时保持不变。 */
const fileRatio = defineModel<number>('fileRatio', { required: true });

/** 切换 DOM 树和文档标题列表。 */
const dom: Ref<boolean> = ref(true);
const props = defineProps<{

  /** 站点模板文件名。 */
  templates: string[];

  /** 当前是否查看构建脚本。 */
  scriptActive: boolean;

  /** 按文档顺序排列的标题。 */
  outline: OutlineItem[];

  /** 可切换的站点列表。 */
  sites: Site[];

  /** 当前站点标识。 */
  id: string;

  /** 当前站点页面树。 */
  tree: PageNode[];

  /** 当前文档路径。 */
  active?: string;

  /** 文件操作进行中。 */
  busy: boolean;

  /** 从画布根元素到选中元素的路径。 */
  path: Crumb[];

  /** 模板指令与占位符的转换器。 */
  adapter?: Adapter;
}>();

/** 站点加载期间显示用户的选择，失败时回退到实际打开的站点。 */
const selectedSite: Ref<string> = ref(props.id);

watch(() => [props.id, props.busy], (): void => {
  if (!props.busy) selectedSite.value = props.id;
});

const emit = defineEmits<{
  open: [path: string | null];
  select: [node: Element];
  hide: [];
  resized: [];
  site: [id: string];
  ask: [action: Action, path?: string];
  refresh: [];
}>();
</script>
