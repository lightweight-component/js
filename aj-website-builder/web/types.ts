export interface Site {
  id: string;
  name: string;
}

export interface PageNode {
  name: string;
  path: string;
  children?: PageNode[];
}

export interface Source {
  body: string;
  revision: string;
  layout?: string;
}

export interface Draft extends Source {
  saved: string;
  savedLayout?: string;
}

export interface SheetFile extends Source {
  name: string;
}

export interface Sheet extends SheetFile {
  saved: string;
}

export interface EditorTab extends Draft {
  path: string;
  template: boolean;
  layout: string;
  savedLayout: string;
}

export interface Session {
  tabs: EditorTab[];
  active: EditorTab;
  sheets: Sheet[];
}
export type Templates = Record<string, string>;
export type Mode = 'code' | 'split' | 'design' | 'preview';
export type Action =
  | 'createSite'
  | 'updateSite'
  | 'deleteSite'
  | 'page'
  | 'folder'
  | 'move'
  | 'delete'
  | 'template'
  | 'renameTemplate';
export type StyleAction = 'create' | 'move' | 'delete' | 'reload';

export interface LibraryForm {
  action: Action;
  id: string;
  name: string;
  path: string;
  preset: 'layout' | 'component';
}

export interface OutlineItem {
  node: Element;
  tag: string;
  text: string;
}

export interface Crumb {
  node: Element;
  name: string;
}

export interface Adapter {
  refreshLabels(body: HTMLElement): void;
  design(source: string, doc: Document): string;
  fragment(source: string, doc: Document): string;
  source(body: HTMLElement): string;
  position(node: Element, text: string): { from: number; to: number } | null;
  decode(text: string): string;
  original(node: Element): string | undefined;
}
export type Styles = Record<string, string>;

export interface PreviewData {
  site: Site;
  path: string;
  body: string;
  layout?: string;
  templates: Templates;
}

export interface EditorHandle {
  iframeEl: HTMLIFrameElement;
  iframeDoc: Document;
  isShowCode: boolean;
  source: string;
  refreshLabels(): void;
  commitDesign(original?: string): void;
  format(name: string): void;
  $refs: {
    code: {
      focused(): boolean;
      history(action: string): void;
      insert(snippet: string): void;
      replaceRange(from: number, to: number, insert: string): void;
    };
  };
}
