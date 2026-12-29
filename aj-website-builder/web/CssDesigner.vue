<template>
  <fieldset class="designer" :disabled="busy">
    <div class="row section">
      <b>{{ i18n('css.sheets', '样式表') }}</b><small>{{ i18n('css.order', '全站 · 文件名顺序') }}</small><span class="spacer"></span>
      <Button type="text" :title="i18n('css.new', '新建样式表')" @click="start('createSheet', 'site.css')">
        <Plus />
      </Button>
      <Button type="text" :title="i18n('css.reload', '重新载入样式表')" @click="manage('reload')">
        <RefreshCw />
      </Button>
      <Button type="text" :title="i18n('css.save', '保存所有样式表')" :disabled="!dirty" @click="emit('save')">
        <Save />
      </Button>
    </div>
    <div v-if="sheet" class="row">
      <Select transfer :aria-label="i18n('css.current', '当前样式表')" :disabled="busy" :model-value="sheet.name" @on-change="current=$event">
        <Option v-for="s in sheets" :key="s.name" :value="s.name">{{ s.name }}{{ s.body !== s.saved ? ' •' : '' }}</Option>
      </Select>
      <Button type="text" :title="i18n('css.rename', '重命名样式表')" @click="start('renameSheet', sheet.name)">
        <Pencil />
      </Button>
      <Button type="text" :title="i18n('css.delete', '删除样式表')" @click="manage('delete')">
        <Trash2 />
      </Button>
    </div>
    <Button type="text" v-else-if="!operation" class="create" @click="start('createSheet', 'site.css')">
      <Plus />{{ i18n('css.first', '创建第一个样式表') }}
    </Button>
    <form v-if="operation" @submit.prevent="submit">
      <b>{{ operationLabels[operation] }}</b>
      <div class="row">
        <EditorInput :aria-label="operationLabels[operation]" v-model="input" :placeholder="operation === 'createSheet' || operation === 'renameSheet' ? 'site.css' : i18n('css.selectorHint', '.class、#id 或标签')" required
          @keydown.esc="operation = ''" />
        <Button type="text" html-type="submit" class="apply">{{ i18n('common.ok', '确定') }}</Button>
        <Button type="text" :title="i18n('common.cancel', '取消')" @click="operation = error = ''">
          <X />
        </Button>
      </div>
      <div v-if="operation === 'createSelector'" class="row">
        <label for="media-condition">@media</label>
        <EditorInput element-id="media-condition" v-model="media" :placeholder="i18n('css.mediaHint', '可选 (max-width: 768px)')" />
      </div>
    </form>
    <div v-if="error || parsed.problem" role="alert">{{ error || parsed.problem }}</div>
    <template v-if="sheet">
      <div class="row section">
        <Button type="text" :aria-pressed="!source" @click="source = false; operation = ''">{{ i18n('css.selectors', '选择器') }}</Button>
        <Button type="text" :aria-pressed="source" @click="source = true; operation = ''">{{ i18n('css.source', '源码') }}</Button>
        <span class="spacer"></span>
        <Button type="text" :title="i18n('css.undo', '撤销样式')" :disabled="!history.undo.length" @click="restore('undo', 'redo')">
          <Undo2 />
        </Button>
        <Button type="text" :title="i18n('css.redo', '重做样式')" :disabled="!history.redo.length" @click="restore('redo', 'undo')">
          <Redo2 />
        </Button>
        <Button type="text" v-if="!source" :title="i18n('css.addSelector', '新增选择器')" :disabled="!!parsed.problem" @click="start('createSelector', suggestion)">
          <Plus />
        </Button>
      </div>
      <EditorInput v-if="source" class="sheet-source" multiline deferred :aria-label="i18n('css.code', '样式表源码')"
        :model-value="sheet.body" @commit="commit($event, 0); error = ''" />
      <template v-else>
        <div class="row">
          <small :title="suggestion">{{ suggestion || i18n('css.none', '未选择元素') }}</small><span class="spacer"></span>
          <Checkbox v-model="matching" :disabled="busy" @on-change="focusMatch">{{ i18n('css.matchOnly', '仅匹配项') }}</Checkbox>
        </div>
        <div class="selectors">
          <Button type="text" v-for="item in list" :key="item.i" :class="{ active: item.i === index }" @click="selectRule(item.i)">
            <i :class="{ matched: item.matches }" :title="item.matches ? i18n('css.match', '匹配当前元素') : i18n('css.unmatched', '未匹配')"></i>
            <span><small v-if="item.context">{{ item.context }}</small>{{ item.rule.selector }}</span>
          </Button>
          <p v-if="!list.length">{{ matching ? i18n('css.noMatch', '没有匹配的选择器') : i18n('css.addHint', '点击 ＋ 添加选择器') }}</p>
        </div>
        <template v-if="active">
          <div class="row section">
            <b :title="active.rule.selector">{{ active.rule.selector }}</b><span class="spacer"></span>
            <Button type="text" :title="i18n('css.editSelector', '修改选择器')" @click="start('editSelector', active.rule.selector)">
              <Pencil />
            </Button>
            <Button type="text" :title="i18n('css.up', '上移规则')" :disabled="!index" @click="reorder(-1)">
              <ArrowUp />
            </Button>
            <Button type="text" :title="i18n('css.down', '下移规则')" :disabled="index === rules.length - 1" @click="reorder(1)">
              <ArrowDown />
            </Button>
            <Button type="text" :title="i18n('css.removeRule', '删除规则')" @click="reorder(0)">
              <Trash2 />
            </Button>
          </div>
          <div v-if="selected && !active.matches" class="row"><small>{{ i18n('css.mismatch', '此规则与当前选中元素不匹配') }}</small></div>
          <div class="row">
            <Button type="text" v-for="(_, key) in groups" :key="key" :aria-pressed="key === group"
              @click="group = key">{{ groupLabels[key] }}</Button>
          </div>
          <div class="row" v-for="key in groups[group]" :key="key">
            <label :for="'css-' + key">{{ key }}</label>
            <ColorPicker v-if="key.endsWith('color')" transfer :disabled="busy" :aria-label="i18n('css.picker', '{name} 拾色器', { name: key })"
              :model-value="color(key)" @on-change="edit(key, $event, findDecl(key))" />
            <EditorInput deferred :element-id="'css-' + key" :list="'options-' + key"
              :model-value="formatted(findDecl(key))" placeholder="—" @commit="edit(key, $event, findDecl(key))" />
            <datalist v-if="options[key]" :id="'options-' + key">
              <option v-for="option in options[key]" :key="option">{{ option }}</option>
            </datalist>
          </div>
          <div class="row section"><b>{{ i18n('css.declarations', '声明') }}</b><small>{{ declarations.length }}</small></div>
          <div class="row" v-for="(decl, i) in declarations" :key="i">
            <label :title="decl.prop">{{ decl.prop }}</label>
            <EditorInput deferred :aria-label="i18n('css.declaration', '声明 {name}', { name: decl.prop })" :model-value="formatted(decl)"
              @commit="edit(decl.prop, $event, decl)" />
            <Button type="text" :title="i18n('common.deleteItem', '删除 {name}', { name: decl.prop })" @click="edit(decl.prop, null, decl)">
              <X />
            </Button>
          </div>
          <form class="row" @submit.prevent="edit(property.trim(), value)">
            <EditorInput :aria-label="i18n('css.property', 'CSS 属性名')" :placeholder="i18n('css.propHint', '样式属性')" v-model="property" required />
            <EditorInput :aria-label="i18n('css.value', 'CSS 属性值')" :placeholder="i18n('css.valueHint', '样式值')" v-model="value" required />
            <Button type="text" html-type="submit" class="apply" :title="i18n('css.addDeclaration', '添加声明')">
              <Plus />
            </Button>
          </form>
        </template>
      </template>
    </template>
    <details :open="!sheet">
      <summary>{{ i18n('css.computed', '计算样式 · 只读') }}</summary>
      <dl><template v-for="(text, key) in styles" :key="key">
          <dt>{{ key }}</dt>
          <dd>{{ text }}</dd>
        </template></dl>
    </details>
  </fieldset>
</template>

<script setup lang="ts">
import { i18n } from './i18n/index.ts';
import EditorInput from './EditorInput.vue';
import { confirmAction } from './confirmation.ts';
import type { ComputedRef } from 'vue';
import type { Sheet, Crumb, Styles, StyleAction } from './types.ts';
import type { Declaration, Rule, ChildNode } from 'postcss';
import { computed, ref, watch, type Ref } from 'vue';
import { Plus, Pencil, Trash2, Save, X, RefreshCw, ArrowUp, ArrowDown, Undo2, Redo2 } from '@lucide/vue';
import { type ParsedRules, readRules, addRule, setDeclaration } from './css-rules.ts';

interface RuleItem {
  i: number;
  rule: Rule;
  context: string;
  matches: boolean;
}

const props = defineProps<{

  /** 当前站点的样式表草稿。 */
  sheets: Sheet[];

  /** 文件操作进行中。 */
  busy: boolean;

  /** 从画布根元素到选中元素的路径。 */
  path: Crumb[];

  /** 选中元素的计算样式。 */
  styles: Styles;
}>();
const emit = defineEmits<{ manage: [action: StyleAction, path?: string, to?: string]; save: [] }>();

/** 用户选择的样式表文件名。 */
const current: Ref<string> = ref('');

/** 当前规则在未筛选规则列表中的索引。 */
const index: Ref<number> = ref(0);

/** 切换整份 CSS 源码和可视化规则编辑。 */
const source: Ref<boolean> = ref(false);

/** 仅显示匹配选中元素的选择器。 */
const matching: Ref<boolean> = ref(false);

/** 正在进行的样式表或选择器操作。 */
const operation: Ref<Operation | ''> = ref('');

type Operation = 'createSheet' | 'renameSheet' | 'createSelector' | 'editSelector';

/** 切换语言时保留正在编辑的操作和输入内容。 */
const operationLabels = computed<Record<Operation, string>>(() => ({
  createSheet: i18n('css.new', '新建样式表'),
  renameSheet: i18n('css.rename', '重命名样式表'),
  createSelector: i18n('css.addSelector', '新增选择器'),
  editSelector: i18n('css.editSelector', '修改选择器'),
}));

/** 文件名或选择器的编辑草稿。 */
const input: Ref<string> = ref('');

/** 当前操作的校验提示。 */
const error: Ref<string> = ref('');

function showError(message: string): void {
  error.value = message;
}

/** 新增 CSS 声明的属性名。 */
const property: Ref<string> = ref('');

/** 新增声明的属性值，可包含 !important。 */
const value: Ref<string> = ref('');

/** 新规则的可选媒体查询条件。 */
const media: Ref<string> = ref('');

/** 当前样式表，未指定时使用首个文件。 */
const sheet: ComputedRef<Sheet | undefined> = computed(
  () => props.sheets.find((item) => item.name === current.value) || props.sheets[0]
);

/** 本站是否存在未保存的样式。 */
const dirty: ComputedRef<boolean> = computed(() => props.sheets.some((item) => item.body !== item.saved));

/** 用于匹配选择器的画布元素。 */
const selected: ComputedRef<Element | undefined> = computed(() => props.path.at(-1)?.node);

/** 优先使用 ID、类名或标签推荐选择器。 */
const suggestion: ComputedRef<string> = computed(() => {
  const el: Element | undefined = props.path.at(-1)?.node;
  if (!el || el.closest('[data-aj-njk]')) return '';
  const name: string = el.id || el.classList[0];
  if (!name || /ajnjk[a-f0-9]{32}x/.test(name)) return el.localName;
  return (el.id ? '#' : '.') + CSS.escape(name);
});

/** 当前 CSS 语法树或解析错误。 */
const parsed: ComputedRef<{ rules: ParsedRules['rules']; problem: string }> = computed(() => {
  try {
    return { ...readRules(sheet.value?.body || ''), problem: '' };
  } catch (e) {
    return { rules: [], problem: String(e) };
  }
});

/** 记录选择器在原文件中的位置及匹配状态。 */
const rules: ComputedRef<RuleItem[]> = computed(() =>
  parsed.value.rules.map(({ rule, context }, i) => {
    let matches: boolean = false;
    try {
      matches = !!props.path.at(-1)?.node.matches(rule.selector);
    } catch { }
    return { i, rule, context, matches };
  })
);

/** 按匹配开关筛选后的可见规则。 */
const list: ComputedRef<RuleItem[]> = computed(() =>
  rules.value.filter((item) => !matching.value || item.matches)
);

/** 当前可编辑规则，筛选后可能为空。 */
const active: ComputedRef<RuleItem | undefined> = computed(() =>
  list.value.find((item) => item.i === index.value)
);

/** 保留声明顺序和重复属性。 */
const declarations: ComputedRef<Declaration[]> = computed(
  () => active.value?.rule.nodes.filter((node) => node.type === 'decl') || []
);
/** 属性分组名称，内部使用固定标识。 */
const groupLabels = computed(() => ({
  text: i18n('css.text', '文字'),
  layout: i18n('css.layout', '布局'),
  appearance: i18n('css.appearance', '外观'),
}));

const groups: Record<'text' | 'layout' | 'appearance', string[]> = {
  text: ['color', 'font-size', 'font-weight', 'font-family', 'line-height', 'text-align', 'letter-spacing'],
  layout: [
    'display',
    'width',
    'height',
    'max-width',
    'margin',
    'padding',
    'gap',
    'justify-content',
    'align-items',
  ],
  appearance: ['background-color', 'border', 'border-radius', 'box-shadow', 'opacity'],
};

/** 当前快捷样式分组。 */
const group: Ref<keyof typeof groups> = ref<keyof typeof groups>('text');
const options: Record<string, string[]> = {
  display: ['block', 'inline', 'inline-block', 'flex', 'grid', 'none'],
  'font-weight': ['normal', 'bold', '400', '500', '600', '700'],
  'text-align': ['left', 'center', 'right', 'justify'],
  'justify-content': ['flex-start', 'center', 'flex-end', 'space-between', 'space-around'],
  'align-items': ['stretch', 'center', 'flex-start', 'flex-end'],
};
type Snapshot = { body: string; i: number };
type UndoStack = Record<'undo' | 'redo', Snapshot[]>;
const stacks: WeakMap<Sheet, Ref<UndoStack>> = new WeakMap<Sheet, Ref<UndoStack>>();

/** 每个样式文件独立维护撤销和重做记录。 */
const history: ComputedRef<UndoStack> = computed(() => {
  if (!sheet.value) return { undo: [], redo: [] };
  if (!stacks.has(sheet.value)) stacks.set(sheet.value, ref<UndoStack>({ undo: [], redo: [] }));
  return stacks.get(sheet.value)!.value;
});

function commit(text: string, next = index.value): void {
  if (!sheet.value || text === sheet.value.body) return;
  const { undo, redo } = history.value;
  undo.push({ body: sheet.value.body, i: index.value });
  if (undo.length > 40) undo.shift();
  redo.length = 0;
  sheet.value.body = text;
  index.value = next;
}

function restore(from: keyof UndoStack, to: keyof UndoStack): void {
  if (!sheet.value) return;
  const previous: Snapshot = history.value[from].pop()!;
  history.value[to].push({ body: sheet.value.body, i: index.value });
  sheet.value.body = previous.body;
  index.value = previous.i;
  error.value = '';
}

function focusMatch(): void {
  const match: RuleItem | undefined = rules.value.findLast((item) => item.matches);
  if (match) index.value = match.i;
}
watch(selected, (): void => {
  if (operation.value === 'editSelector') operation.value = '';
  focusMatch();
});
watch(
  sheet,
  (): void => {
    index.value = 0;
    operation.value = error.value = '';
    focusMatch();
  },
  { immediate: true }
);
watch([sheet, index], (): void => {
  property.value = value.value = error.value = '';
});

function selectRule(i: number): void {
  index.value = i;
  operation.value = error.value = '';
}

async function manage(action: StyleAction): Promise<void> {
  const name: string | undefined = sheet.value?.name;
  if (action === 'delete' && !(await confirmAction(i18n('css.deletePrompt', '将 {name} 移入回收目录？未保存的样式修改也将丢弃。', { name: name ?? '' }), i18n('common.delete', '确认删除')))) return;
  if (action === 'reload' && dirty.value && !(await confirmAction(i18n('css.reloadPrompt', '重新载入全部样式表并放弃样式草稿？'), i18n('common.reload', '重新载入')))) return;
  emit('manage', action, name);
}

function start(action: Operation, initial = ''): void {
  operation.value = action;
  media.value = '';
  input.value = initial;
  error.value = '';
}

function submit(): void {
  let text: string = input.value.trim();
  if (!text) return;

  const action = operation.value;

  if (!sheet.value && action !== 'createSheet') return;

  if (action === 'createSheet' || action === 'renameSheet') {
    if (!text.endsWith('.css')) text += '.css';

    if (props.sheets.some((item) => item.name.toLowerCase() === text.toLowerCase()))
      return showError(i18n('css.exists', '样式表已存在'));

    const create: boolean = action === 'createSheet';
    emit('manage', create ? 'create' : 'move', create ? text : sheet.value?.name, create ? undefined : text);
    current.value = text;
  } else {
    if (!sheet.value) return;

    if (!validSelector(text)) return showError(i18n('css.invalidSelector', '请输入有效的 CSS 选择器'));

    try {
      const { root, rules } = readRules(sheet.value.body);

      if (action === 'createSelector') {
        const condition: string = media.value.trim();

        if (condition && window.matchMedia(condition).media === 'not all') return showError(i18n('css.invalidMedia', '媒体条件无效'));

        addRule(root, text, condition);
        matching.value = false;
        commit(root.toString(), rules.length);
      } else {
        rules[index.value].rule.selector = text;
        commit(root.toString());
      }
    } catch (e) {
      return showError(String(e));
    }
  }

  operation.value = error.value = '';
}

function validSelector(text: string): boolean {
  try {
    document.querySelector(text);

    return true;
  } catch {
    return false;
  }
}

async function reorder(offset: number): Promise<void> {
  if (!sheet.value) return;

  const { root, rules } = readRules(sheet.value.body);
  const rule: Rule = rules[index.value].rule;
  const sibling: Rule | undefined = rules[index.value + offset]?.rule;

  if (offset === 0) {
    if (!(await confirmAction(i18n('css.rulePrompt', '删除规则 {selector} 及其声明？', { selector: rule.selector }), i18n('common.delete', '确认删除')))) return;

    rule.remove();
    commit(root.toString(), Math.max(0, index.value - 1));
  } else if (sibling?.parent === rule.parent) {
    if (offset < 0) sibling.before(rule.remove());
    else sibling.after(rule.remove());

    commit(root.toString(), index.value + offset);
  } else error.value = i18n('css.moveError', '只能在同一规则组中移动');
}

const findDecl = (key: string): Declaration | undefined =>
  declarations.value.findLast((item) => item.prop === key);

const formatted = (item?: Declaration): string =>
  item ? item.value + (item.important ? ' !important' : '') : '';

function edit(key: string, text: string | null, target?: Declaration): void {
  if (!sheet.value) return;
  error.value = '';

  try {
    const { root, rules } = readRules(sheet.value.body);
    const rule: Rule = rules[index.value].rule;
    const existing: ChildNode | undefined = target && rule.nodes[active.value!.rule.index(target)];

    if (text === null || !text.trim())
      existing?.remove();
    else {
      const raw: string = text
        .trim()
        .replace(/!\s*important\s*$/i, '')
        .trim();

      if (!raw || !CSS.supports(key, raw))
       throw Error(i18n('css.invalidProperty', '请检查 CSS 属性名、值和单位'));
      
      setDeclaration(rule, key, text.trim(), existing?.type === 'decl' ? existing : undefined);
    }

    commit(root.toString());
    property.value = value.value = '';
  } catch (e) {
    error.value = String(e);
  }
}

function color(key: string): string {
  const raw: string = findDecl(key)?.value || props.styles[key];

  if (!raw || !CSS.supports('color', raw)) return '#000000';

  const ctx: CanvasRenderingContext2D = document.createElement('canvas').getContext('2d')!;
  ctx.fillStyle = raw;

  return ctx.fillStyle.startsWith('#') ? ctx.fillStyle : '#000000';
}
</script>

<style lang="less">
@import (reference) './styles/tokens.less';

.tools.wide {
  .panel-title {
    position: sticky;
    top: 0;
    z-index: 1;
  }
}

.designer {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
  font-size: 12px;

  .row {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 5px 10px;
  }

  .section > b:first-child {
    flex-shrink: 0;
    max-width: 50%;
  }

  .section {
    margin: 10px 0 6px;
    padding: 5px 10px;
    background: var(--heading);
    border-block: @divider;
  }

  .section:first-child {
    margin-top: 0;
    border-top: 0;
  }

  button {
    padding: 5px 4px;
  }

  svg.lucide {
    width: 15px;
    height: 15px;
  }

  .row > .ivu-input-wrapper,
  .row > .ivu-select {
    flex: 1;
    min-width: 0;
  }

  .ivu-input {
    font: 13px @mono;
  }

  .row > .ivu-color-picker {
    flex: none;
  }

  .row label:first-child {
    width: 105px;
    font:
      12px Consolas,
      monospace;
    color: #47556b;
  }

  label,
  b,
  small {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  small {
    float: none;
  }

  .create,
  [aria-pressed='true'],
  .apply {
    background: var(--tint);
    color: var(--accent);
    font-weight: 600;
  }

  .create {
    max-width: calc(100% - 24px);
    white-space: normal;
    margin: 12px;
    padding: 8px;
  }

  form:not(.row) {
    padding: 8px 0;
    background: #eaf4f0;
  }

  form>b {
    padding-left: 12px;
  }

  .selectors {
    max-height: 155px;
    overflow: auto;
    background: var(--surface);
    padding: 4px 8px;
  }

  .selectors button {
    width: 100%;
    font:
      13px Consolas,
      monospace;
    text-align: left;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .selectors small {
    display: block;
    color: var(--muted);
    white-space: normal;
  }

  .selectors i {
    width: 7px;
    height: 7px;
    flex: none;
    border-radius: 100%;
    background: var(--line);
  }

  .selectors i.matched {
    background: #0dac82;
  }

  .sheet-source {
    display: block;
    margin: 10px;
    width: calc(100% - 20px);

    textarea {
      height: 50vh;
      resize: vertical;
      font: 13px/1.6 @mono;
    }
  }

  details {
    margin-top: 12px;
    border-top: @divider;
  }

  [role='alert'] {
    overflow-wrap: anywhere;
    padding: 6px 10px;
  }
}
</style>
