import { apiError, i18n } from './i18n/index.ts';
import { confirmAction } from './confirmation.ts';
import type { Ref, ComputedRef, WritableComputedRef } from 'vue';
import { ref, computed, reactive } from 'vue';
import type {
  Action,
  Draft,
  EditorTab,
  LibraryForm,
  PageNode,
  Session,
  Sheet,
  SheetFile,
  Site,
  Source,
  StyleAction,
  Templates,
} from './types.ts';

async function request<T = void>(route: string, params?: object): Promise<T> {
  const response: Response = await fetch(
    '/api/' + route,
    params && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    }
  );
  const result: T & { error?: string } = await response.json();
  if (!response.ok) throw Error(apiError(result));
  return result;
}

const matches = (path: string, prefix: string): boolean => path === prefix || path.startsWith(prefix + '/');
export const changed = (doc: Draft): boolean => doc.body !== doc.saved || doc.layout !== doc.savedLayout;

interface LibraryState {
  sites: Ref<Site[]>;
  id: Ref<string>;
  site: ComputedRef<Site | undefined>;
  tree: Ref<PageNode[]>;
  templates: Ref<Templates>;
  tabs: ComputedRef<EditorTab[]>;
  current: ComputedRef<EditorTab | undefined>;
  html: WritableComputedRef<string>;
  sheets: ComputedRef<Sheet[]>;
  dirty: ComputedRef<boolean>;
  pending: ComputedRef<boolean>;
  busy: Ref<boolean>;
  error: Ref<string>;
  dialog: Ref<LibraryForm | null>;
  load(): Promise<void>;
  refresh(): Promise<void>;
  select(key: string): Promise<void>;
  open(path: string): Promise<void>;
  close(doc: EditorTab): Promise<void>;
  save(): Promise<void>;
  reload(): Promise<void>;
  manageStyle(action: StyleAction, path?: string, to?: string): Promise<void>;
  saveStyles(): Promise<void>;
  ask(action: Action, path?: string): void;
  submit(): Promise<void>;
}

export function useLibrary(): LibraryState {

  /** 可切换的站点列表。 */
  const sites: Ref<Site[]> = ref<Site[]>([]);

  /** 当前站点标识。 */
  const id: Ref<string> = ref('');

  /** 当前站点的页面目录。 */
  const tree: Ref<PageNode[]> = ref<PageNode[]>([]);

  /** 防止并发文件操作。 */
  const busy: Ref<boolean> = ref(false);

  /** 最近一次请求的错误信息。 */
  const error: Ref<string> = ref('');

  /** 当前站点已保存的模板源码，按文件名索引。 */
  const templates: Ref<Templates> = ref<Templates>({});

  /** 按站点保留打开的文档和未保存草稿。 */
  const sessions: Map<string, Session> = reactive(new Map<string, Session>());

  /** 当前站点的编辑会话。 */
  const session: ComputedRef<Session | undefined> = computed(() => sessions.get(id.value));

  /** 当前站点已打开的文档。 */
  const tabs: ComputedRef<EditorTab[]> = computed(() => session.value?.tabs || []);

  /** 当前页面或模板，加载前为空。 */
  const current: ComputedRef<EditorTab | undefined> = computed(() => session.value?.active);

  /** 当前站点元数据。 */
  const site: ComputedRef<Site | undefined> = computed(() => sites.value.find((s) => s.id === id.value));

  /** 双向绑定当前文档源码，不包含页面布局标记。 */
  const html: WritableComputedRef<string> = computed({
    get: () => current.value?.body ?? '',
    set: (value): void => {
      if (current.value) current.value.body = value;
    },
  });

  /** 按加载顺序排列的站点样式草稿。 */
  const sheets: ComputedRef<Sheet[]> = computed(() => session.value?.sheets || []);

  /** 当前文档或本站样式是否需要保存。 */
  const dirty: ComputedRef<boolean> = computed(
    () => !!current.value && (changed(current.value) || sheets.value.some(changed))
  );

  /** 任一站点存在草稿时提示离开确认。 */
  const pending: ComputedRef<boolean> = computed(() =>
    Array.from(sessions.values()).some((s) => s.tabs.some(changed) || s.sheets.some(changed))
  );

  /** 当前文件或站点操作表单，关闭时为 null。 */
  const dialog: Ref<LibraryForm | null> = ref<LibraryForm | null>(null);
  const endpoint = (key: string, path: string): string => 'page?' + new URLSearchParams({ id: key, path });

  async function run(task: () => Promise<void>): Promise<void> {
    if (busy.value) return;
    busy.value = true;
    error.value = '';
    try {
      await task();
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    } finally {
      busy.value = false;
    }
  }

  async function read(key: string, path: string): Promise<EditorTab> {
    const { body, revision, layout = '' } = await request<Source>(endpoint(key, path));
    return {
      path,
      body,
      saved: body,
      revision,
      template: path.endsWith('.njk'),
      layout,
      savedLayout: layout,
    };
  }

  async function switchTo(key: string): Promise<void> {
    const [nodes, sources, styles] = await Promise.all([
      request<PageNode[]>('tree?id=' + key),
      request<Templates>('templates?id=' + key),
      request<SheetFile[]>('styles?id=' + key),
    ]);
    if (!sessions.has(key)) {
      const home: EditorTab = await read(key, 'index.html');
      sessions.set(key, { tabs: [home], active: home, sheets: [] });
    }
    mergeStyles(sessions.get(key)!, styles);
    templates.value = sources;
    tree.value = nodes;
    id.value = key;
    localStorage.setItem('aj-builder.site', key);
  }

  function load(): Promise<void> {
    return run(async (): Promise<void> => {
      sites.value = await request<Site[]>('sites');
      const last: string | null = localStorage.getItem('aj-builder.site');
      await switchTo(sites.value.some((s) => s.id === last) ? last! : 'default');
    });
  }

  async function activate(path: string): Promise<void> {
    let doc: EditorTab | undefined = tabs.value.find((d) => d.path === path);
    if (!doc) {
      doc = await read(id.value, path);
      tabs.value.push(doc);
    }
    session.value!.active = doc;
  }

  async function close(doc: EditorTab): Promise<void> {
    if (busy.value || doc.path === 'index.html') return;
    if (changed(doc) && !(await confirmAction(i18n('file.closePrompt', '放弃 {path} 未保存的修改？', { path: doc.path }), i18n('common.discard', '放弃修改')))) return;
    if (doc === current.value) session.value!.active = tabs.value[0];
    tabs.value.splice(tabs.value.indexOf(doc), 1);
  }

  function mergeStyles(target: Session, files: SheetFile[], from?: string, to?: string): void {
    const drafts: Sheet[] = target.sheets.filter((s) => changed(s) && (s.name !== from || !!to));
    if (from) {
      const sheet: Sheet | undefined = drafts.find((s) => s.name === from);
      if (sheet && to) sheet.name = to;
    }
    target.sheets = files.map(
      (file) => drafts.find((s) => s.name === file.name) || { ...file, saved: file.body }
    );
    for (const draft of drafts) if (draft.name && !target.sheets.includes(draft)) target.sheets.push(draft);
  }

  function manageStyle(action: StyleAction, path?: string, to?: string): Promise<void> {
    return run(async (): Promise<void> => {
      if (action === 'reload') {
        const files: SheetFile[] = await request<SheetFile[]>('styles?id=' + id.value);
        session.value!.sheets = files.map((file) => ({ ...file, saved: file.body }));
        return;
      }
      const version: string | undefined = sheets.value.find((s) => s.name === path)?.revision;
      const files: SheetFile[] = await request<SheetFile[]>('library', {
        kind: 'style',
        action,
        id: id.value,
        path,
        to,
        version,
      });
      mergeStyles(session.value!, files, action === 'create' ? undefined : path, to);
    });
  }

  async function saveSheets(): Promise<void> {
    for (const sheet of sheets.value.filter(changed)) {
      const { name: path, body, revision: version } = sheet;
      const result: { revision: string } = await request<{ revision: string }>('library', {
        kind: 'style',
        action: 'save',
        id: id.value,
        path,
        body,
        version,
      });
      sheet.saved = body;
      sheet.revision = result.revision;
    }
  }
  const save = (): Promise<void> =>
    run(async (): Promise<void> => {
      await saveSheets();
      const doc: EditorTab | undefined = current.value;
      if (!doc || !changed(doc)) return;
      const { path, body, layout, revision: version } = doc;
      const result: { revision: string } = await request<{ revision: string }>('library', {
        action: 'save',
        id: id.value,
        path,
        body,
        layout,
        version,
      });
      if (doc.template) templates.value[path] = body;
      doc.savedLayout = layout;
      doc.saved = body;
      doc.revision = result.revision;
    });

  async function reload(): Promise<void> {
    const doc: EditorTab | undefined = current.value;
    if (!doc || (changed(doc) && !(await confirmAction(i18n('file.reloadPrompt', '从磁盘重新载入 {path} 并放弃此页未保存的修改？', { path: doc.path }), i18n('common.reload', '重新载入')))))
      return;
    const startBody: string = doc.body,
      startLayout: string = doc.layout;
    return run(async (): Promise<void> => {
      const fresh: EditorTab = await read(id.value, doc.path);

      // 请求期间有新的编辑时保留草稿。
      if (doc.body !== startBody || doc.layout !== startLayout)
        throw Error(i18n('file.changed', '载入期间页面有修改，已保留当前内容'));
      Object.assign(doc, fresh);
      if (doc.template) templates.value[doc.path] = doc.body;
    });
  }

  function ask(action: Action, path = ''): void {
    error.value = '';
    const isSite: boolean = action.endsWith('Site');
    dialog.value = {
      action,
      path,
      id: action === 'createSite' ? '' : id.value,
      preset: 'layout',
      name: isSite
        ? action === 'createSite'
          ? ''
          : site.value!.name
        : action === 'move' || action === 'renameTemplate'
          ? path
          : path
            ? path + '/'
            : '',
    };
  }

  function submit(): Promise<void> {
    return run(async (): Promise<void> => {
      const { action, id: siteId, name, path } = dialog.value!;
      if (action.endsWith('Site')) {
        const key: string = siteId.trim();
        await request('library', { action, id: key, name: name.trim() });
        if (action === 'deleteSite') sessions.delete(key);
        sites.value = await request<Site[]>('sites');
        await switchTo(action === 'deleteSite' ? 'default' : key);
      } else if (action === 'template' || path.endsWith('.njk')) {
        let to: string = name.trim();
        if (!to.endsWith('.njk')) to += '.njk';
        if (
          action !== 'template' &&
          tabs.value.some(
            (d) => d.layout === path || (d.template && d.path !== path && d.body.includes(path))
          )
        )
          throw Error(i18n('template.inUse', '请先移除打开文档中对此模板的引用'));
        const op: 'create' | 'delete' | 'move' =
          action === 'template' ? 'create' : action === 'delete' ? 'delete' : 'move';
        await request('library', {
          id: id.value,
          action: op,
          path: op === 'create' ? to : path,
          to,
          preset: dialog.value!.preset,
        });
        const doc: EditorTab | undefined = tabs.value.find((item) => item.path === path);
        if (doc && op === 'move') doc.path = to;
        if (doc && op === 'delete') {
          if (current.value === doc) session.value!.active = tabs.value[0];
          tabs.value.splice(tabs.value.indexOf(doc), 1);
        }
        templates.value = await request<Templates>('templates?id=' + id.value);
        if (op === 'create') await activate(to);
      } else {
        let to: string = name.trim();
        if (to.endsWith('.njk')) throw Error(i18n('template.directory', '请通过模板目录创建模板'));
        if ((action === 'page' || (action === 'move' && path.endsWith('.html'))) && !to.endsWith('.html'))
          to += '.html';
        const create: boolean = action === 'page' || action === 'folder';
        if ((action === 'folder' || (action === 'move' && !path.endsWith('.html'))) && to.includes('.'))
          throw Error(i18n('file.folderName', '文件夹名称不能包含句点'));
        await request('library', {
          action: create ? 'create' : action,
          id: id.value,
          path: create ? to : path,
          to,
        });
        if (action === 'move') {
          for (const doc of tabs.value)
            if (matches(doc.path, path)) doc.path = to + doc.path.slice(path.length);
        }
        if (action === 'delete') {
          if (matches(current.value!.path, path)) session.value!.active = tabs.value[0];
          session.value!.tabs = tabs.value.filter((doc) => !matches(doc.path, path));
        }
        tree.value = await request<PageNode[]>('tree?id=' + id.value);
        if (action === 'page') await activate(to);
      }
      dialog.value = null;
    });
  }
  return {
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
    sheets,
    manageStyle,
    saveStyles: (): Promise<void> => run(saveSheets),
    load,
    reload,
    save,
    close,
    ask,
    submit,
    open: (path: string): Promise<void> => run(() => activate(path)),
    select: (key: string): Promise<void> => run(() => switchTo(key)),
    refresh: (): Promise<void> =>
      run(async (): Promise<void> => {
        sites.value = await request<Site[]>('sites');
        templates.value = await request<Templates>('templates?id=' + id.value);
        tree.value = await request<PageNode[]>('tree?id=' + id.value);
      }),
  };
}
