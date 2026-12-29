import { apiMessage as i18n, type ApiMessage } from './api-message.ts';
import type { Stats } from 'node:fs';
import njk from 'nunjucks';
import { parse } from 'postcss';
import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import type { Site, PageNode, Source, SheetFile, Templates } from './web/types.ts';

export type ChangeResult = SheetFile[] | Site | { revision?: string };

interface Change {
  id: string;
  action: string;
  path?: string;
  kind?: string;
  name?: string;
  body?: string;
  to?: string;
  version?: string;
  layout?: string;
  preset?: string;
}

function check(ok: unknown, message: ApiMessage = i18n('error.path', '无效的路径或文件类型')): asserts ok {
  if (!ok) throw Object.assign(new Error(message.error), { status: 400, messageData: message });
}
const stat = (file: string): Stats | undefined => lstatSync(file, { throwIfNoEntry: false });
const valid = (name: unknown): name is string =>
  typeof name === 'string' &&
  /^[\p{L}\p{N}_-]{1,80}$/u.test(name) &&
  !/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name);
const validSite = (id: string): boolean => valid(id) && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(id);
const isPage = (name: string): boolean => name.endsWith('.html') && valid(name.slice(0, -5));
const isTemplate = (name: unknown): boolean =>
  typeof name === 'string' && name.endsWith('.njk') && valid(name.slice(0, -4));
const isStyle = (name: unknown): name is string =>
  typeof name === 'string' && name.endsWith('.css') && valid(name.slice(0, -4));
const binding: RegExp = /^<!-- aj-layout: ([\p{L}\p{N}_-]+\.njk) -->\r?\n/u;
const revision = (body: string | Buffer): string => createHash('sha256').update(body).digest('hex');
const byName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name, 'zh', { numeric: true });

function replace(path: string, body: string): void {
  const temp: string = path + '.' + randomUUID() + '.tmp';
  writeFileSync(temp, body, { flag: 'wx' });
  try {
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

interface Entry {
  file: string;
  info: Stats | undefined;
  page: boolean;
}

export interface Library {
  sites(): Site[];
  tree(id: string, path?: string): PageNode[];
  read(id: string, path: string): Source;
  change(input: Change): ChangeResult;
  templates(id: string): Templates;
  styles(id: string): SheetFile[];
}

export function library(root: string): Library {
  const base: string = join(root, 'sites');

  function siteDir(id: string): string {
    check(validSite(id), i18n('error.siteId', '站点标识限 1–64 位小写英文、数字、下划线或短横线，首位为字母或数字'));
    check(stat(base)?.isDirectory());
    return join(base, id);
  }

  function config(id: string): string {
    const dir: string = siteDir(id);
    const file: string = join(dir, 'site.json');
    check(stat(dir)?.isDirectory() && stat(file)?.isFile(), i18n('error.site', '站点不存在或配置无效'));
    return file;
  }

  function sites(): Site[] {
    check(stat(base)?.isDirectory());
    return readdirSync(base, { withFileTypes: true })
      .filter((e) => e.isDirectory() && validSite(e.name) && stat(join(base, e.name, 'site.json'))?.isFile())
      .map(({ name: id }) => {
        const { name } = JSON.parse(readFileSync(config(id), 'utf8'));
        return { id, name };
      })
      .sort(byName);
  }

  // 每一级都检查真实目录，避免跟随符号链接或 Windows 目录联接。
  function directory(id: string, path = ''): string {
    config(id);
    let dir: string = join(id === 'default' ? root : siteDir(id), 'pages');
    check(stat(dir)?.isDirectory());
    check(typeof path === 'string');
    for (const part of path ? path.split('/') : []) {
      check(valid(part));
      dir = join(dir, part);
      check(stat(dir)?.isDirectory(), i18n('error.directory', '目录不存在或为链接'));
    }
    return dir;
  }

  function entry(id: string, path: string): Entry {
    check(typeof path === 'string');
    check(id !== 'default' || !/^sites(\/|$)/i.test(path), i18n('error.reserved', 'sites 是保留目录'));
    const parts: string[] = path.split('/');
    const name: string = parts.pop()!;
    check(parts.every(valid) && (valid(name) || isPage(name)));
    const file: string = join(directory(id, parts.join('/')), name);
    const info: Stats | undefined = stat(file);
    if (info) check(isPage(name) ? info.isFile() : info.isDirectory());
    return { file, info, page: isPage(name) };
  }

  function tree(id: string, path = ''): PageNode[] {
    const items: PageNode[] = [];
    for (const e of readdirSync(directory(id, path), { withFileTypes: true })) {
      const name: string = e.name;
      const key: string = path ? path + '/' + name : name;
      if (e.isDirectory() && valid(name)) items.push({ name, path: key, children: tree(id, key) });
      else if (e.isFile() && isPage(name)) items.push({ name, path: key });
    }
    return items.sort((a, b) => Number(!!b.children) - Number(!!a.children) || byName(a, b));
  }

  function styleDir(id: string): string {
    config(id);
    const dir: string = join(siteDir(id), 'styles');
    if (stat(dir)) check(stat(dir)?.isDirectory());
    return dir;
  }

  function styles(id: string): SheetFile[] {
    const dir: string = styleDir(id);
    if (!stat(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
      .filter((item) => item.isFile() && isStyle(item.name))
      .sort(byName)
      .map(({ name }) => {
        const body: string = readFileSync(join(dir, name), 'utf8');
        return { name, body, revision: revision(body) };
      });
  }

  function styleChange({ id, path, action, to, body, version }: Change): SheetFile[] | { revision: string } {
    const dir: string = styleDir(id);
    check(isStyle(path), i18n('error.sheetName', '样式表名限中文、字母、数字、下划线和短横线，后缀为 .css'));
    const file: string = join(dir, path);
    if (action === 'create') {
      check(!stat(file), i18n('css.exists', '样式表已存在'));
      if (!stat(dir)) mkdirSync(dir);
      writeFileSync(file, '', { flag: 'wx' });
    } else {
      check(stat(file)?.isFile(), i18n('error.sheet', '样式表不存在或为链接'));
      check(revision(readFileSync(file)) === version, i18n('error.sheetChanged', '样式表已在磁盘中变更，请备份修改后重新载入'));
      if (action === 'save') {
        check(typeof body === 'string' && Buffer.byteLength(body) <= 2097152, i18n('error.sheetSize', '样式表不能超过 2 MB'));
        try {
          parse(body);
        } catch (error) {
          check(false, i18n('error.css', 'CSS 语法错误 {detail}', { detail: String(error) }));
        }
        replace(file, body);
        return { revision: revision(body) };
      } else if (action === 'move') {
        check(isStyle(to) && !stat(join(dir, to)), i18n('error.rename', '新名称无效或已存在'));
        renameSync(file, join(dir, to));
      } else if (action === 'delete') trash(file, id);
      else check(false, i18n('error.sheetAction', '不支持的样式表操作'));
    }
    return styles(id);
  }

  function templateDir(id: string): string {
    config(id);
    const dir: string = join(siteDir(id), 'templates');
    if (stat(dir)) check(stat(dir)?.isDirectory());
    return dir;
  }

  function templateFile(id: string, name?: string): string {
    check(name && isTemplate(name), i18n('error.templateName', '模板名限中文、字母、数字、下划线和短横线，后缀为 .njk'));
    const file: string = join(templateDir(id), name);
    if (stat(file)) check(stat(file)?.isFile());
    return file;
  }

  function templates(id: string): Templates {
    const dir: string = templateDir(id);
    if (!stat(dir)) return {};
    return Object.fromEntries(
      readdirSync(dir, { withFileTypes: true })
        .filter((item) => item.isFile() && isTemplate(item.name))
        .sort(byName)
        .map(({ name }) => [name, readFileSync(templateFile(id, name), 'utf8')])
    );
  }

  function templateChange({ id, path = '', action, to, body, version, preset }: Change): {
    revision?: string;
  } {
    const file: string = templateFile(id, path);
    const exists: Stats | undefined = stat(file);
    if (action === 'create') {
      check(!exists, i18n('error.templateExists', '模板已存在'));
      if (!stat(templateDir(id))) mkdirSync(templateDir(id));
      const initial: string =
        preset === 'component'
          ? '<header><strong>{{ site.name }}</strong></header>\n'
          : '<header><h2>{{ site.name }}</h2></header>\n<main>{{ content | safe }}</main>\n<footer>© {{ site.name }}</footer>\n';
      writeFileSync(file, initial, { flag: 'wx' });
      return {};
    }
    check(exists, i18n('error.template', '模板不存在'));
    if (action === 'save') {
      check(typeof body === 'string' && Buffer.byteLength(body) <= 2097152, i18n('error.templateSize', '模板不能超过 2 MB'));
      check(read(id, path).revision === version, i18n('error.templateChanged', '模板已被其他窗口修改，请先备份草稿并重新载入'));
      check(!/ajnjk[a-f0-9]{32}x\d+z/.test(body), i18n('error.token', '发现无法还原的模板占位符，请在源码中重新插入该指令'));
      try {
        njk.parser.parse(body);
      } catch (e) {
        check(false, i18n('error.njk', 'Nunjucks 语法错误：{detail}', { detail: String(e) }));
      }
      replace(file, body);
      return { revision: revision(body) };
    }
    function checkUsage(nodes: PageNode[]): void {
      for (const node of nodes) {
        if (node.children) checkUsage(node.children);
        else
          check(
            read(id, node.path).layout?.toLowerCase() !== path.toLowerCase(),
            i18n('error.unbind', '请先取消页面 {path} 的模板绑定', { path: node.path })
          );
      }
    }
    checkUsage(tree(id));
    for (const [name, source] of Object.entries(templates(id))) {
      check(
        name === path || !source.toLowerCase().includes(path.toLowerCase()),
        i18n('error.reference', '请先移除 {name} 对此模板的引用', { name })
      );
    }
    if (action === 'move') {
      const target: string = templateFile(id, to);
      check(!stat(target), i18n('error.target', '目标模板已存在'));
      renameSync(file, target);
    } else if (action === 'delete') trash(file, id);
    else check(false, i18n('error.action', '不支持的操作'));
    return {};
  }

  function read(id: string, path: string): Source {
    if (isTemplate(path)) {
      const file: string = templateFile(id, path);
      check(stat(file), i18n('error.template', '模板不存在'));
      const body: string = readFileSync(file, 'utf8');
      return { body, revision: revision(body) };
    }
    const { file, info, page } = entry(id, path);
    check(page && info, i18n('error.page', '页面不存在'));
    const source: string = readFileSync(file, 'utf8');
    const layout: string = source.match(binding)?.[1] || '';
    return { body: source.replace(binding, ''), layout, revision: revision(source) };
  }

  function trash(file: string, id: string): void {
    const dir: string = join(root, '.trash');
    if (!stat(dir)) mkdirSync(dir);
    check(stat(dir)?.isDirectory());
    const target: string = join(dir, id + '-' + Date.now() + '-' + randomUUID());
    mkdirSync(target);
    renameSync(file, join(target, file.split(/[\\/]/).pop()!));
  }

  function change(input: Change): ChangeResult {
    if (input.kind === 'style') return styleChange(input);
    const { action, id, name, path = '', to = '', body, version, layout = '' } = input;
    if (isTemplate(path)) return templateChange(input);
    const dir: string = siteDir(id);
    if (action === 'createSite' || action === 'updateSite') {
      check(typeof name === 'string' && name.trim() && name.length <= 80, i18n('error.siteName', '请输入站点名称（最多 80 字）'));
      const data: Site = { id, name: name.trim() };
      if (action === 'createSite') {
        check(!stat(dir), i18n('error.duplicateId', '站点标识已存在'));
        mkdirSync(dir);
        mkdirSync(join(dir, 'pages'));
        writeFileSync(join(dir, 'pages/index.html'), '<h1>首页</h1>\n');
        writeFileSync(join(dir, 'site.json'), JSON.stringify(data, null, 2));
      } else {
        const file: string = config(id);
        replace(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), ...data }, null, 2));
      }
      return data;
    }
    if (action === 'deleteSite') {
      config(id);
      check(id !== 'default', i18n('error.defaultSite', '默认站点不能删除'));
      trash(dir, id);
      return {};
    }
    const { file, info, page } = entry(id, path);
    if (action === 'create') {
      check(!info, i18n('error.exists', '文件或文件夹已存在'));
      if (page) writeFileSync(file, '<h1>' + path.split('/').pop()!.slice(0, -5) + '</h1>\n', { flag: 'wx' });
      else mkdirSync(file);
      return {};
    }
    check(info, i18n('error.file', '文件或目录不存在'));
    if (action === 'save') {
      check(page && typeof body === 'string' && Buffer.byteLength(body) <= 2097152, i18n('error.pageSize', '页面大小不能超过 2 MB'));
      check(read(id, path).revision === version, i18n('error.pageChanged', '磁盘内容已变更，请先复制当前修改并重新打开页面'));
      if (layout) check(Object.hasOwn(templates(id), layout), i18n('error.layout', '所选模板不存在'));
      const source: string = layout ? '<!-- aj-layout: ' + layout + ' -->\n' + body : body;
      replace(file, source);
      return { revision: revision(source) };
    }
    check(path.toLowerCase() !== 'index.html', i18n('error.home', '站点首页不能移动或删除'));
    if (action === 'move') {
      const target: Entry = entry(id, to);
      check(!target.info && target.page === page, i18n('error.destination', '目标已存在或类型不符'));
      check(!to.toLowerCase().startsWith(path.toLowerCase() + '/'), i18n('error.parent', '不能移动到自身目录'));
      renameSync(file, target.file);
    } else if (action === 'delete') trash(file, id);
    else check(false, i18n('error.action', '不支持的操作'));
    return {};
  }
  return { sites, tree, read, change, templates, styles };
}
