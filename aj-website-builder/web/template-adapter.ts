import { i18n } from './i18n/index.ts';
import type { Adapter } from './types.ts';

const pairs: Set<string> = new Set([
  'if',
  'for',
  'block',
  'macro',
  'call',
  'filter',
  'raw',
  'verbatim',
  'asyncEach',
  'asyncAll',
  'switch',
]);
const closes: Record<string, string> = { asyncEach: 'endeach', asyncAll: 'endall' };

// 按引号边界扫描指令，避免把字符串中的 }} 或 %} 当作结束符。
function tokenAt(text: string, start: number): number {
  const mark: string = text[start + 1];
  const close: string = mark === '{' ? '}}' : mark + '}';
  let quote: string = '';
  for (let i: number = start + 2; i < text.length; i++) {
    if (quote) {
      if (text[i] === '\\') i++;
      else if (text[i] === quote) quote = '';
    } else if (text.startsWith(close, i)) return i + 2;
    else if (mark !== '#' && /['"]/.test(text[i])) quote = text[i];
  }
  return text.length;
}

export function protect(source: string, encode: (code: string, start: number) => string): string {
  const pattern: RegExp = /\{[\{%#]/g;
  const stack: string[] = [];
  let match: RegExpExecArray | null,
    start: number = 0,
    last: number = 0,
    result: string = '';
  while ((match = pattern.exec(source))) {
    if (!stack.length) start = match.index;
    const end: number = tokenAt(source, match.index);
    const token: string = source.slice(match.index, end);
    pattern.lastIndex = end;
    if (token.startsWith('{%')) {
      const tag: string = token.match(/^\{%-?\s*(\w+)/)?.[1] ?? '';
      if (tag === 'raw' || tag === 'verbatim') {
        const closing: RegExp = new RegExp('\\{%-?\\s*end' + tag + '\\s*-?%\\}', 'g');
        closing.lastIndex = end;
        pattern.lastIndex = closing.exec(source) ? closing.lastIndex : source.length;
      } else if (pairs.has(tag) || (tag === 'set' && !token.includes('=')))
        stack.push(closes[tag] || 'end' + tag);
      else if (stack.length && tag === stack.at(-1)) stack.pop();
    }
    if (!stack.length) {
      result += source.slice(last, start) + encode(source.slice(start, pattern.lastIndex), start);
      last = pattern.lastIndex;
    }
  }
  return (
    result +
    (stack.length ? source.slice(last, start) + encode(source.slice(start), start) : source.slice(last))
  );
}

function describe(code: string): [string, string] {
  const variable: string | undefined = code.match(/^\{\{-?\s*([\s\S]*?)\s*-?\}\}$/)?.[1];
  if (variable) {
    if (/^content\s*(\||$)/.test(variable)) return ['slot', i18n('template.body', '页面正文')];
    return [
      'variable',
      ({ 'site.name': i18n('site.name', '站点名称'), title: i18n('template.title', '页面标题'), 'page.path': i18n('template.path', '页面路径') } as Record<string, string>)[
        variable
      ] || variable,
    ];
  }
  const include: RegExpMatchArray | null = code.match(/^\{%-?\s*include\s+["']([^"']+)["']/);
  if (include) return ['include', i18n('template.include', '组件 · {name}', { name: include[1] })];
  return [
    'logic',
    code.startsWith('{#') ? i18n('template.comment', '模板注释') : i18n('template.block', '源码块 · {name}', { name: (code.match(/^\{%-?\s*(\w+)/)?.[1] || 'Nunjucks') }),
  ];
}

// 映射在同一文档的撤销历史中持续有效。属性中的指令保留为纯文本标识。
export function createTemplateAdapter(): Adapter {
  const prefix: string = 'ajnjk' + crypto.randomUUID().replaceAll('-', '') + 'x';
  const ids: Map<string, string> = new Map<string, string>(),
    originals: Map<string, string> = new Map<string, string>();
  const marker: RegExp = new RegExp(prefix + '[0-9]+z', 'g');

  function encode(code: string): string {
    if (!ids.has(code)) {
      const id: string = prefix + ids.size + 'z';
      ids.set(code, id);
      originals.set(id, code);
    }
    return ids.get(code)!;
  }
  let head: string = '',
    tail: string = '';

  function design(source: string, doc: Document): string {

    // 完整文档仅将 body 内部交给 designMode，文档外壳保留原始源码。
    const parts: RegExpMatchArray | null = source.match(
      /^([\s\S]*?<body\b[^>]*>)([\s\S]*)(<\/body\s*>[\s\S]*)$/i
    );
    head = parts?.[1] ?? '';
    tail = parts?.[3] ?? '';
    return fragment(parts?.[2] ?? source, doc);
  }

  function labelChip(chip: HTMLElement, code: string): void {
    const [kind, label] = describe(code);
    chip.dataset.kind = kind;
    chip.title = code + ' · ' + i18n('template.editHint', '双击编辑源码');
    chip.textContent = label;
  }

  function refreshLabels(body: HTMLElement): void {
    for (const chip of body.querySelectorAll<HTMLElement>('[data-aj-njk]')) {
      const code: string | undefined = originals.get(chip.dataset.ajNjk!);
      if (code) labelChip(chip, code);
    }
  }

  function fragment(source: string, doc: Document): string {
    const container: HTMLTemplateElement = doc.createElement('template');
    container.innerHTML = protect(source, encode);
    const walker: TreeWalker = doc.createTreeWalker(container.content, 4);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      if (!node.data.includes(prefix) || node.parentElement?.closest('script,style,title,textarea,option'))
        continue;
      const fragment: DocumentFragment = doc.createDocumentFragment();
      let last: number = 0;
      for (const match of node.data.matchAll(marker)) {
        const code: string = originals.get(match[0])!;
        const chip: HTMLSpanElement = doc.createElement('span');
        chip.setAttribute('contenteditable', 'false');
        chip.dataset.ajNjk = match[0];
        labelChip(chip, code);
        fragment.append(node.data.slice(last, match.index), chip);
        last = match.index + match[0].length;
      }
      fragment.append(node.data.slice(last));
      node.replaceWith(fragment);
    }
    return container.innerHTML;
  }

  function serialized(body: HTMLElement, target?: Element): string {
    const copy: HTMLElement = body.cloneNode(true) as HTMLElement;
    const selected: number = target ? Array.from(body.querySelectorAll('[data-aj-njk]')).indexOf(target) : -1;
    const chips: NodeListOf<Element> = copy.querySelectorAll('[data-aj-njk]');
    for (const [index, chip] of chips.entries()) {
      const key: string = chip.getAttribute('data-aj-njk')!;
      if (originals.has(key)) chip.replaceWith(index === selected ? prefix + 'selected' : key);
    }

    // 浏览器会为标签中独立出现的条件属性自动加上空值。
    return copy.innerHTML.replace(new RegExp('(' + prefix + '[0-9]+z)=""', 'g'), '$1');
  }

  function source(body: HTMLElement): string {
    return head + serialized(body).replace(marker, (key) => originals.get(key) ?? key) + tail;
  }

  // 静态属性也可能使用同一变量，按包含属性在内的源码顺序定位被双击的指令。
  function position(node: Element, text: string): { from: number; to: number } | null {
    const before: string = serialized(node.ownerDocument.body, node).split(prefix + 'selected')[0];
    const index: number = Array.from(before.matchAll(marker)).length;
    const original: string | undefined = originals.get(node.getAttribute('data-aj-njk')!);
    let count: number = 0,
      range: { from: number; to: number } | null = null;
    const prefixSize: number = head.replace(/\r\n/g, '\n').length;
    protect(text.slice(prefixSize), (code, start) => {
      if (count++ === index && code === original)
        range = { from: prefixSize + start, to: prefixSize + start + code.length };
      return '';
    });
    return range as { from: number; to: number } | null;
  }
  const decode = (text: string): string => text.replace(marker, (key) => originals.get(key) ?? key);
  return {
    design,
    refreshLabels,
    fragment,
    source,
    position,
    decode,
    original: (node: Element): string | undefined => originals.get(node.getAttribute('data-aj-njk') || ''),
  };
}
