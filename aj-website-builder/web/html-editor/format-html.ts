import { i18n } from '../i18n/index.ts';
import { htmlLanguage } from '@codemirror/lang-html';
import { isolateHistory } from '@codemirror/commands';
import { EditorSelection, type EditorState, type TransactionSpec } from '@codemirror/state';

export class FragmentError extends Error {}

const settings = { parser: 'html', tabWidth: 4, printWidth: 120, useTabs: false };

// Prettier 会自动补全某些未闭合的标签，局部格式化时不能与选区外的结束标签重复。
function checkFragment(text: string): void {
  htmlLanguage.parser.parse(text).iterate({
    enter(node) {
      if (
        node.type.isError ||
        (node.name === 'Element' &&
          node.node.firstChild?.name === 'OpenTag' &&
          node.node.lastChild?.name !== 'CloseTag')
      ) {
        throw new FragmentError(i18n('source.fragment', '请选择完整的 HTML 标签或片段'));
      }
    },
  });
}

export async function formatHtml(state: EditorState): Promise<TransactionSpec | null> {
  const { doc, selection } = state;
  const ranges = selection.ranges.filter((range) => !range.empty);
  const [prettier, plugin] = await Promise.all([
    import('prettier/standalone'),
    import('prettier/plugins/html'),
  ]);
  const options = { ...settings, plugins: [plugin] };
  const annotations = isolateHistory.of('full');
  if (!ranges.length) {
    const text = doc.toString();
    const { formatted, cursorOffset } = await prettier.formatWithCursor(text, {
      ...options,
      cursorOffset: selection.main.head,
    });
    if (formatted === text) return null;
    return {
      changes: { from: 0, to: doc.length, insert: formatted },
      selection: { anchor: Math.max(0, cursorOffset) },
      annotations,
      scrollIntoView: true,
    };
  }

  const changes = [];
  const selections = [];
  let offset = 0;
  for (const range of ranges) {
    const { from, to } = range;
    const text = doc.sliceString(from, to);
    let insert = text;
    if (text.trim()) {
      checkFragment(text);
      // 保留选区两端空白和原有的外层缩进，不扩展到整行。
      const leading = text.slice(0, text.length - text.trimStart().length);
      const trailing = text.slice(text.trimEnd().length);
      const start = from + leading.length;
      const line = doc.lineAt(start);
      const indent = doc.sliceString(line.from, start).match(/^[ \t]*/)?.[0] ?? '';
      const formatted = await prettier.format(text.trim(), options);
      insert = leading + formatted.trimEnd().replace(/\n/g, '\n' + indent) + trailing;
    }
    if (insert !== text) changes.push({ from, to, insert });
    const left = from + offset;
    const right = left + insert.length;
    selections.push(
      range.anchor === from ? EditorSelection.range(left, right) : EditorSelection.range(right, left),
    );
    offset += insert.length - text.length;
  }
  if (!changes.length) return null;
  return {
    changes,
    selection: EditorSelection.create(selections, Math.max(0, ranges.indexOf(selection.main))),
    annotations,
    scrollIntoView: true,
  };
}
