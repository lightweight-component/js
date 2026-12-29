<template>
  <aside class="tools" :class="{wide:tab==='css'}">
    <div class="panel-title">
      <Button type="text" :aria-pressed="tab === 'insert'" @click="tab = 'insert'">{{ i18n('menu.insert', '插入') }}</Button>
      <Button type="text" :aria-pressed="tab === 'css'" @click="tab = 'css'">CSS Designer</Button>
      <Button type="text" :title="i18n('insert.hide', '收起工具面板')" @click="$emit('hide')"><PanelRightClose/></Button>
    </div>
    <template v-if="tab === 'insert'">
      <details open v-for="[id, title, items] in groups" :key="id">
        <summary>{{ title }} <small v-if="id === 'template' && !template">{{ i18n('insert.templateOnly', '模板专用') }}</small></summary>
        <div class="include" v-if="id === 'template' && template">
          <small>{{ i18n('insert.hint', '双击画布中的占位块可编辑指令') }}</small>
          <Select transfer clearable :aria-label="i18n('insert.select', '选择公共组件')" :placeholder="i18n('insert.placeholder', '选择要引用的 .njk')" v-model="component">
            <Option v-for="name in templates" :key="name" :value="name">{{ name }}</Option>
          </Select>
        </div>
        <div class="tiles">
          <Button type="text" v-for="([label,icon,snippet], index) in items" :key="index" :disabled="!canInsert || !snippet || (id === 'template' && !template)"
            :title="id==='template' && !snippet ? i18n('insert.first', '请先选择组件') : !snippet ? i18n('common.pending', '待接入') : i18n('insert.action', '插入{label}', { label })" @mousedown.prevent @click="snippet && $emit('insert', snippet)">
            <component :is="icon"/>{{ label }}
          </Button>
        </div>
      </details>
    </template>
    <div v-show="tab==='css'"><slot/></div>
  </aside>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import type { Ref, ComputedRef } from 'vue';
import { ref, computed } from 'vue';
import {
  Heading,
  Type,
  Link2,
  List,
  ListOrdered,
  Quote,
  Minus,
  Table2,
  SquareDashed,
  Code,
  Braces,
  PanelsTopLeft,
  Component,
  PanelRightClose,
  Image,
} from '@lucide/vue';

const props = defineProps<{

  /** 允许插入内容。 */
  canInsert: boolean;

  /** 站点模板文件名。 */
  templates: string[];

  /** 当前文档是否为模板。 */
  template?: boolean;
}>();
defineEmits<{ insert: [snippet: string]; hide: [] }>();
type Group = ['common' | 'template', string, [string, typeof Heading, (string | null)?][]];

/** 右侧面板当前功能。 */
const tab: Ref<'insert' | 'css'> = ref('insert');

/** 要插入的公共组件模板名。 */
const component: Ref<string> = ref('');

/** 按当前文档类型排列插入工具组。 */
const groups: ComputedRef<Group[]> = computed(() =>
  (
    [
      [
        'common', i18n('insert.common', '常用元素'),
        [
          [i18n('insert.heading', '标题'), Heading, '<h2>标题</h2>'],
          [i18n('insert.paragraph', '段落'), Type, '<p>段落文本</p>'],
          [i18n('insert.link', '链接'), Link2, '<a href="#">链接</a>'],
          [i18n('insert.image', '图片'), Image],
          [i18n('insert.unordered', '无序列表'), List, '<ul><li>列表项</li></ul>'],
          [i18n('insert.ordered', '有序列表'), ListOrdered, '<ol><li>列表项</li></ol>'],
          [i18n('insert.quote', '引用'), Quote, '<blockquote>引用文本</blockquote>'],
          [i18n('insert.divider', '分隔线'), Minus, '<hr>'],
          [
            i18n('insert.table', '表格'),
            Table2,
            '<table border="1"><tbody><tr><td>单元格</td><td>单元格</td></tr></tbody></table>',
          ],
          [i18n('insert.container', '容器'), SquareDashed, '<div>容器</div>'],
        ],
      ],
      [
        'template', i18n('insert.template', '模板元素'),
        [
          [i18n('site.name', '站点名称'), Braces, '{{ site.name }}'],
          [i18n('template.title', '页面标题'), Code, '{{ title }}'],
          [i18n('insert.content', '正文区域'), PanelsTopLeft, '{{ content | safe }}'],
          [
            i18n('insert.component', '公共组件'),
            Component,
            props.templates.includes(component.value) ? '{% include "' + component.value + '" %}' : null,
          ],
        ],
      ],
    ] as Group[]
  ).sort(([a], [b]) => (props.template ? Number(b === 'template') - Number(a === 'template') : 0))
);
</script>
