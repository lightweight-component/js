<template>
  <div class="outline dom-tree" ref="tree" role="region" :aria-label="i18n('outline.dom', 'DOM 大纲')">
    <Tree v-if="rows.length" :data="rows" :select-node="false"
      @on-toggle-expand="(row: DomRow) => expanded.set(row.node, row.expand)">
      <template #title="{ data: row }">
        <Button type="text" :class="{ active: row.node === selected }" :title="row.title + ' ' + row.label"
          @click.stop="emit('select', row.node)">
          <code>{{ row.title }}</code><span>{{ row.label }}</span>
        </Button>
      </template>
    </Tree>
    <p v-else>{{ i18n('outline.noElements', '暂无可显示的元素') }}</p>
  </div>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import type { Ref, ComputedRef } from 'vue';
import type { Crumb, Adapter } from './types.ts';
import { computed, ref, shallowReactive, watch } from 'vue';

const props = defineProps<{
  /** 从画布根元素到选中元素的路径。 */
  path: Crumb[];

  /** 模板指令与占位符的转换器。 */
  adapter?: Adapter;
}>();
const emit = defineEmits<{ select: [node: Element] }>();

interface DomRow {
  node: Element;
  label: string;
  expand: boolean;
  title: string;
  children: (DomRow | { children: never[] })[];
}

/** DOM 大纲的滚动容器。 */
const tree: Ref<HTMLDivElement | undefined> = ref<HTMLDivElement>();

/** 按元素记录展开状态，移除节点后可自动回收。 */
const expanded: WeakMap<Element, boolean> = shallowReactive(new WeakMap<Element, boolean>());

/** 与画布和属性检查器同步的元素。 */
const selected: ComputedRef<Element | undefined> = computed(() => props.path.at(-1)?.node);
const decode = (text: string): string => props.adapter?.decode(text) ?? text;

watch(selected,
  (): void => {
    for (const { node } of props.path.slice(0, -1)) expanded.set(node, true);
  },
  { immediate: true }
);
watch(selected, () => tree.value?.querySelector('.active')?.scrollIntoView({ block: 'nearest' }), {
  flush: 'post',
});

/** 仅为展开的分支生成子树数据。 */
const rows: ComputedRef<DomRow[]> = computed(() => {
  function visit(node: Element, depth: number): DomRow {
    const token: string | undefined = props.adapter?.original(node);
    const suffix: string =
      (node.id ? '#' + node.id : '') + Array.from(node.classList, (name) => '.' + name).join('');
    const label: string =
      token ||
      decode(suffix || (!node.childElementCount ? (node.textContent || '').trim().slice(0, 90) : ''));
    const open: boolean = expanded.get(node) ?? (depth < 3 && node.localName !== 'svg');

    // 折叠分支只提供展开标志，避免为大型 SVG 创建完整组件树。
    const children: DomRow['children'] = open
      ? Array.from(node.children, (child) => visit(child, depth + 1))
      : node.childElementCount
        ? [{ children: [] }]
        : [];
    return { node, label, expand: open, title: token ? 'njk' : node.localName, children };
  }
  return props.path.length ? [visit(props.path[0].node, 0)] : [];
});
</script>
