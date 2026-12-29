import { locale } from './i18n/index.ts';
import type { Ref, ShallowRef } from 'vue';
import { shallowRef, watch } from 'vue';
import type { Adapter, Crumb, EditorHandle, OutlineItem, Styles } from './types.ts';

interface Edit {
  node: Element;
  name: string;
  before: string | null;
  value: string | null;
  original?: string;
}

interface InspectorState {
  outline: ShallowRef<OutlineItem[]>;
  path: ShallowRef<Crumb[]>;
  selected: ShallowRef<Element | undefined>;
  styles: ShallowRef<Styles>;
  inspect(target?: Node | null): void;
  attach(document: Document): void;
  change(name: string, value: string | null): void;
  history(action: string): boolean;
}

export function useInspector(
  html: Ref<string>,
  adapter: Ref<Adapter | undefined>,
  editor: Ref<EditorHandle | undefined>
): InspectorState {

  /** 文档大纲中的标题及其真实 DOM 节点。 */
  const outline: ShallowRef<OutlineItem[]> = shallowRef<OutlineItem[]>([]);

  /** 从 body 到当前选中元素的标签路径。 */
  const path: ShallowRef<Crumb[]> = shallowRef<Crumb[]>([]);

  /** 画布与 DOM 树共享的当前元素。 */
  const selected: ShallowRef<Element | undefined> = shallowRef<Element>();

  /** 当前元素在画布内的计算样式。 */
  const styles: ShallowRef<Styles> = shallowRef<Styles>({});
  const undo: Edit[] = [],
    redo: Edit[] = [];
  let doc: Document,
    highlight: HTMLStyleElement,
    internal: boolean = false;

  function inspect(target?: Node | null): void {
    if (!doc?.defaultView) return;
    const element: Element | null | undefined =
      target?.nodeType === 1 ? (target as Element) : target?.parentElement;
    const node: Element = element && doc.body.contains(element) ? element : doc.body;
    selected.value = node;
    const ancestors: Crumb[] = [];
    for (let el: Element | null = node; el && el !== doc.documentElement; el = el.parentElement)
      ancestors.unshift({ node: el, name: el.localName });
    path.value = ancestors;

    // 选中框仅写入编辑器的 head，避免在源码中留下临时属性。
    const selector: string = ancestors
      .slice(1)
      .map(
        ({ node }) =>
          ' > :nth-child(' + (Array.prototype.indexOf.call(node.parentElement!.children, node) + 1) + ')'
      )
      .join('');
    highlight.textContent = selector
      ? 'body' + selector + ' {outline:2px solid #07977e !important;outline-offset:2px !important}'
      : '';
    const css: CSSStyleDeclaration = doc.defaultView.getComputedStyle(node);
    styles.value = Object.fromEntries(
      [
        'display',
        'width',
        'height',
        'font-family',
        'font-size',
        'font-weight',
        'line-height',
        'color',
        'background-color',
        'margin',
        'padding',
      ].map((key) => [key, css.getPropertyValue(key)])
    );
  }

  function refresh(): void {
    if (!doc?.defaultView) return;
    outline.value = Array.from(doc.body.querySelectorAll('h1,h2,h3,h4,h5,h6'), (node) => ({
      node,
      tag: node.tagName,
      text: adapter.value?.decode(node.textContent) ?? node.textContent,
    }));
    inspect(selected.value);
  }

  function write(node: Element, name: string, value: string | null, original?: string): void {
    if (value === null) node.removeAttribute(name);
    else node.setAttribute(name, value);
    internal = true;
    try {
      editor.value!.commitDesign(original);
    } finally {
      internal = false;
    }
    inspect(node);
  }

  function change(name: string, value: string | null): void {
    const node: Element | undefined = selected.value;
    if (!node || node === doc.body || !doc.body.contains(node) || node.closest('[data-aj-njk]')) return;
    const before: string | null = node.getAttribute(name);
    if (before === value) return;
    undo.push({ node, name, before, value, original: undo.length ? undefined : html.value });
    if (undo.length > 100) undo.shift();
    redo.length = 0;
    write(node, name, value);
  }

  function history(action: string): boolean {
    const backwards: boolean = action === 'undo';
    const entry: Edit | undefined = (backwards ? undo : redo).pop();
    if (!entry || !doc.body.contains(entry.node)) return false;
    write(
      entry.node,
      entry.name,
      backwards ? entry.before : entry.value,
      backwards ? entry.original : undefined
    );
    const destination: Edit[] = backwards ? redo : undo;
    destination.push(entry);
    return true;
  }

  function attach(document: Document): void {
    doc = document;
    undo.length = redo.length = 0;
    highlight = doc.createElement('style');
    doc.head.append(highlight);
    doc.addEventListener('click', (event) => inspect(event.target as Node));
    doc.addEventListener('keyup', (): void => {
      if (doc.getSelection()?.anchorNode) inspect(doc.getSelection()?.anchorNode);
    });
    refresh();
  }

  // 源码重建或直接编辑正文后，旧节点的属性记录不再可靠。
  watch(
    html,
    (): void => {
      if (!internal) undo.length = redo.length = 0;
    },
    { flush: 'sync' }
  );
  watch(locale, (): void => {
    if (!adapter.value) return;
    editor.value?.refreshLabels();
    refresh();
  });
  watch(html, refresh, { flush: 'post' });
  return { outline, path, selected, styles, inspect, attach, change, history };
}
