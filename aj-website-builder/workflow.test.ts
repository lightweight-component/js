import en from './web/i18n/locales/en-US.json' with { type: 'json' };
import tw from './web/i18n/locales/zh-TW.json' with { type: 'json' };
import { apiError, i18n, locale } from './web/i18n/index.ts';
import { nextTick } from 'vue';
import { useEditorLayout } from './web/use-editor-layout.ts';
import type { Rule } from 'postcss';
import type { ParsedRules } from './web/css-rules.ts';
import type { ChangeResult } from './library.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, mkdir, symlink, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Eleventy from '@11ty/eleventy';
import { pageApi } from './server.ts';
import { library, type Library } from './library.ts';
import njk from 'nunjucks';
import browserNjk from 'nunjucks/browser/nunjucks.js';
import { renderLayout } from './layout.ts';
import { withStyles } from './render.ts';
import { readRules, addRule, setDeclaration } from './web/css-rules.ts';
import { protect } from './web/template-adapter.ts';
import type { PageNode, Site, PreviewData, Source } from './web/types.ts';
import type { TestContext } from 'node:test';
import type { AddressInfo } from 'node:net';

async function fixture(t: TestContext): Promise<{ dir: string; store: Library }> {
  const dir: string = await mkdtemp(join(tmpdir(), 'aj-builder-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'sites'));
  const store: Library = library(dir);
  for (const id of ['one', 'two']) store.change({ action: 'createSite', id, name: id });
  return { dir, store };
}

test('站点隔离，嵌套页面、目录移动、删除和回收', async (t): Promise<void> => {
  const { store, dir } = await fixture(t);
  const edit = (action: string, path?: string, to?: string): ChangeResult =>
    store.change({ action, id: 'one', path, to });
  assert.throws(() => store.change({ action: 'createSite', id: 'one', name: '重复' }));
  store.change({ action: 'updateSite', id: 'one', name: '中文站点' });
  assert.equal(store.sites().find((s) => s.id === 'one')!.name, '中文站点');
  edit('create', '产品');
  edit('create', '产品/a.html');
  edit('move', '产品', 'news');
  edit('move', 'news/a.html', 'news/b.html');
  assert.equal(store.tree('one')[0].children![0].path, 'news/b.html');
  assert.throws(() => store.read('two', 'news/b.html'));
  assert.throws(() => edit('create', 'news/b.html'));
  assert.throws(() => edit('delete', 'index.html'));
  assert.throws(() => edit('move', 'news', 'news/sub'));
  edit('delete', 'news');
  assert.equal(store.tree('one').length, 1);
  edit('deleteSite');
  assert.deepEqual(
    store.sites().map((s) => s.id),
    ['two']
  );
  assert.equal((await readdir(join(dir, '.trash'))).length, 2);
});

test('拒绝跨目录、链接、非法后缀和保留文件名', async (t): Promise<void> => {
  const { store, dir } = await fixture(t);
  const create = (path: string): ChangeResult => store.change({ id: 'one', action: 'create', path });
  for (const path of ['../x.html', '/abc.html', 'a\\b.html', 'CON.html', 'x.js', 'bad:stream', '..'])
    assert.throws(() => create(path));
  await symlink(join(dir, 'sites/two/pages'), join(dir, 'sites/one/pages/link'), 'junction');
  assert.throws(() => create('link/out.html'));
  assert.throws(() => store.read('../two', 'index.html'));
});

test('本地接口支持保存和清空，拒绝跨域和过期版本', async (t): Promise<void> => {
  const { dir } = await fixture(t);
  const server: ReturnType<typeof createServer> = createServer(pageApi(dir));
  t.after((): void => {
    server.close();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin: string = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const read = async (): Promise<Source> => (await fetch(origin + '/api/page?id=one&path=index.html')).json();
  const save = (body: string, version: string, from = origin): Promise<Response> =>
    fetch(origin + '/api/library', {
      method: 'POST',
      headers: { origin: from, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'one', action: 'save', path: 'index.html', body, version }),
    });
  for (const body of ['<h1>你好 {{ title }}</h1>', '']) {
    const { revision } = await read();
    assert.equal((await save(body, revision, 'https://example.org')).status, 403);
    assert.equal((await save(body, revision)).status, 200);
    const conflict: Response = await save('overwrite', revision);
    assert.equal(conflict.status, 400);
    const data = await conflict.json();
    assert.equal(data.key, 'error.pageChanged');
    assert.match(data.error, /磁盘内容已变更/);
    assert.equal((await read()).body, body);
  }
});

test('11ty 输出与各站点预览一致', async (): Promise<void> => {
  const pages: Array<{ outputPath: string; content: string }> = await new Eleventy().toJSON();
  const store: Library = library(process.cwd());
  const expected: Map<string, string> = new Map<string, string>();

  function walk(site: Site, nodes: PageNode[]): void {
    for (const item of nodes) {
      if (item.children) walk(site, item.children);
      else
        expected.set(
          (site.id === 'default' ? '' : 'sites/' + site.id + '/') + item.path,
          withStyles(
            renderLayout(browserNjk, {
              ...store.read(site.id, item.path),
              site,
              path: item.path,
              templates: store.templates(site.id),
            }),
            store.styles(site.id)
          )
        );
    }
  }
  for (const site of store.sites()) walk(site, store.tree(site.id));
  assert.equal(pages.length, expected.size);
  for (const page of pages)
    assert.equal(page.content, expected.get(page.outputPath.replaceAll('\\', '/').split('_site/').pop()!));
});

test('模板管理、页面绑定、站点隔离、引用保护与渲染', async (t): Promise<void> => {
  const { store } = await fixture(t);
  const id: string = 'one';
  const edit = (action: string, path: string, extra = {}): ChangeResult =>
    store.change({ id, action, path, ...extra });
  const save = (path: string, body: string, layout = ''): ChangeResult =>
    edit('save', path, { body, layout, version: store.read(id, path).revision });
  edit('create', '头部.njk', { preset: 'component' });
  edit('move', '头部.njk', { to: 'header.njk' });
  edit('create', 'layout.njk');
  assert.deepEqual(store.templates('two'), {});
  assert.throws(() => store.read('two', 'layout.njk'));
  assert.throws(() => edit('create', '../bad.njk'));
  assert.throws(() => save('layout.njk', '{% if site.name %}'), /语法/);
  const code: string =
    '{% include "header.njk" %}<main>{{ content | safe }}</main>{% if title %}{{ title }}{% endif %}';
  save('layout.njk', code);
  assert.equal(store.read(id, 'layout.njk').body, code);
  assert.throws(() => edit('delete', 'header.njk'), /引用/);
  assert.throws(() => save('index.html', 'test', 'missing.njk'), /不存在/);
  save('index.html', '<b>正文 {{ x }}</b>', 'layout.njk');
  assert.throws(() => edit('move', 'layout.njk', { to: 'other.njk' }), /绑定/);
  const doc: Source = store.read(id, 'index.html');
  assert.equal(doc.layout, 'layout.njk');
  assert.equal(doc.body, '<b>正文 {{ x }}</b>');
  const data: PreviewData = {
    ...doc,
    path: 'index.html',
    site: { id, name: 'A&B' },
    templates: store.templates(id),
  };
  const output: string = renderLayout(njk, data);
  assert.match(output, /A&amp;B/);
  assert.match(output, /<main><b>正文 {{ x }}<\/b><\/main>首页/);
  assert.equal(output, renderLayout(browserNjk, data));
  save('index.html', doc.body);
  edit('delete', 'layout.njk');
  edit('delete', 'header.njk');
  assert.deepEqual(store.templates(id), {});
});

test('嵌套逻辑、属性、引号、注释和 raw 块完整保护', (): void => {
  const tokens: string[] = [];
  const code: string =
    '<a href="{{ page.path }}">{{ "}}" }}</a>{% if a %}{% for i in list %}{{ i }}{% endfor %}{% endif %}{# 备注 #}{% raw %}{{ test }}{% endraw %}';
  const mask: string = protect(code, (part) => {
    tokens.push(part);
    return '◆';
  });
  assert.equal(mask, '<a href="◆">◆</a>◆◆◆');
  assert.equal(
    mask.replaceAll('◆', () => tokens.shift()!),
    code
  );
});

test('完整文档与继承模板不重复生成页面外壳', (): void => {
  const data: PreviewData = {
    site: { id: 'one', name: 'test' },
    path: 'index.html',
    body: '正文',
    layout: 'child.njk',
    templates: {
      'base.njk': '<!doctype html><html><body>{% block main %}{% endblock %}</body></html>',
      'child.njk': '{% extends "base.njk" %}{% block main %}{{ content | safe }}{% endblock %}',
    },
  };
  assert.equal(renderLayout(njk, data), '<!doctype html><html><body>正文</body></html>');
  assert.throws(() => renderLayout(njk, { ...data, layout: '../outside.njk' }));
});

test('站点样式表隔离、排序、并发保护、重命名和回收', async (t): Promise<void> => {
  const { store, dir } = await fixture(t);
  const op = (action: string, path: string, extra = {}): ChangeResult =>
    store.change({ kind: 'style', id: 'one', action, path, ...extra });
  assert.throws(() => op('create', '../escape.css'));
  assert.throws(() => op('create', 'site.js'));
  op('create', '10-main.css');
  op('create', '2-base.css');
  assert.deepEqual(store.styles('two'), []);
  assert.deepEqual(
    store.styles('one').map((s) => s.name),
    ['2-base.css', '10-main.css']
  );
  const { name, revision: version } = store.styles('one')[0];
  assert.throws(() => op('save', name, { version, body: 'h1 {' }), /语法/);
  const result: ChangeResult = op('save', name, { version, body: 'h1 { color:red }' });
  assert.ok('revision' in result && result.revision);
  assert.throws(() => op('save', name, { version, body: 'h1 {}' }), /变更/);
  assert.throws(() => op('delete', name, { version }), /变更/);
  op('move', name, { version: result.revision, to: '1-theme.css' });
  assert.equal(store.styles('one')[0].body, 'h1 { color:red }');
  op('delete', '1-theme.css', { version: result.revision });
  assert.equal(store.styles('one').length, 1);
  assert.equal((await readdir(join(dir, '.trash'))).length, 1);
});

test('可视化规则保留注释、媒体查询、重复声明和关键帧', (): void => {
  const css: string =
    '/* note */\n@media print { h1 { color:red; color:blue !important } }\n@keyframes fade { from { opacity:0 } }';
  const { root, rules } = readRules(css);
  assert.equal(rules.length, 1);
  assert.equal(rules[0].context, '@media print');
  setDeclaration(rules[0].rule, 'color', 'green');
  assert.equal(root.toString(), css.replace('blue !important', 'green'));
  addRule(root, '.card', '(max-width: 768px)');
  addRule(root, '#title');
  const edited: ParsedRules = readRules(root.toString());
  assert.equal(edited.rules[1].context, '@media (max-width: 768px)');
  const last: Rule = edited.rules[2].rule;
  setDeclaration(last, '--theme', 'teal !important');
  assert.match(edited.root.toString(), /--theme:\s*teal !important/);
  assert.throws(() => setDeclaration(last, 'color', 'red; margin:0'));
  assert.throws(() => addRule(root, 'p {} h1'));
  assert.throws(() => addRule(root, 'p', 'print {} a'));
  const sample: ParsedRules = readRules('.a{} .b{}');
  sample.rules[1].rule.after(sample.rules[0].rule.remove());
  assert.deepEqual(
    readRules(sample.root.toString()).rules.map((item) => item.rule.selector),
    ['.b', '.a']
  );
});

test('样式嵌入完整模板，保留顺序并转义 style 结束标签', (): void => {
  const html: string = '<html><head><title>T</title></head><body>A</body></html>';
  const out: string = withStyles(html, [{ body: 'a{}' }, { body: 'p::after{ content:"</style>$&" }' }]);
  assert.ok(out.includes('<style>a{}</style>\n<style>p::after'));
  assert.equal(out.match(/<\/style>/g)?.length, 2);
  assert.ok(out.includes('$&'));
  assert.equal(withStyles(html, []), html);
});

test('工作台恢复四个分隔位置和折叠状态，重置只清除布局', async (): Promise<void> => {
  const storage: Map<string, string> = new Map([['aj-builder.theme', 'dark']]);
  const host = {
    innerWidth: 1600,
    innerHeight: 900,
    localStorage: {
      getItem: (key: string): string | null => storage.get(key) ?? null,
      setItem(key: string, value: string): void { storage.set(key, value); },
      removeItem(key: string): void { storage.delete(key); },
    },
  };
  const first = useEditorLayout(host);
  first.leftWidth.value = 360;
  first.fileRatio.value = 0.48;
  first.toolsWidth.value = 415;
  first.inspectorHeight.value = 245;
  assert.equal(storage.has('aj-builder.layout'), false);
  first.saveLayout();
  const restored = useEditorLayout(host);
  const sizes = (): number[] => [
    restored.leftWidth.value, restored.fileRatio.value, restored.toolsWidth.value, restored.inspectorHeight.value,
  ];
  assert.deepEqual(sizes(), [360, 0.48, 415, 245]);
  restored.right.value = false;
  await nextTick();
  assert.equal(useEditorLayout(host).right.value, false);

  host.innerWidth = 1300;
  restored.resetLayout();
  await nextTick();
  assert.deepEqual(sizes(), [208, 0.6, 300, 190]);
  assert.equal(restored.right.value, true);
  assert.deepEqual([...storage], [['aj-builder.theme', 'dark']]);

  storage.set('aj-builder.layout', '{invalid');
  assert.equal(useEditorLayout(host).fileRatio.value, 0.6);
});

test('工作台中英文切换、具名参数和缺失翻译回退', (): void => {
  const path: string = '新闻/page.njk';
  const prompt = (): string => i18n('file.closePrompt', '放弃 {path} 未保存的修改？', { path });
  assert.equal(locale.value, 'zh-CN');
  assert.equal(prompt(), '放弃 新闻/page.njk 未保存的修改？');
  try {
    locale.value = 'en-US';
    assert.equal(i18n('menu.file', '文件'), 'File');
    assert.equal(prompt(), 'Discard unsaved changes to 新闻/page.njk?');
    assert.equal(i18n('test.missing', '打开 {path}', { path }), '打开 新闻/page.njk');
  } finally {
    locale.value = 'zh-CN';
  }
  assert.equal(i18n('menu.file', '文件'), '文件');
});

test('正体中文与英文的翻译键和具名参数一致，错误提示保留文件名', (): void => {
  function parameters(messages: Record<string, Record<string, string>>): Record<string, string[]> {
    return Object.fromEntries(Object.entries(messages).flatMap(([group, entries]) =>
      Object.entries(entries).map(([key, text]) => {
        assert.ok(text.trim(), group + '.' + key);
        return [group + '.' + key, (text.match(/\{\w+\}/g) ?? []).sort()];
      })
    ));
  }

  assert.deepEqual(parameters(tw), parameters(en));
  const error = { key: 'error.unbind', values: { path: '旅游/index.html' }, error: '请先取消页面 旅游/index.html 的模板绑定' };
  try {
    locale.value = 'zh-TW';
    assert.equal(i18n('outline.dom', 'DOM 大纲'), 'DOM 大綱');
    assert.equal(i18n('css.addSelector', '新增选择器'), '新增選擇器');
    assert.equal(apiError(error), '請先解除頁面 旅游/index.html 的範本繫結。');
    locale.value = 'en-US';
    assert.equal(apiError(error), 'Unlink the template from 旅游/index.html first.');
  } finally {
    locale.value = 'zh-CN';
  }
  assert.equal(apiError(error), error.error);
});
