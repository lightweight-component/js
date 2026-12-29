import { library, type Library } from '../library.ts';
import njk from 'nunjucks';
import { renderLayout } from '../layout.ts';
import { withStyles } from '../render.ts';
import type { Site, PageNode } from '../web/types.ts';

interface Page {
  site: Site;
  path: string;
}

interface TemplateData {
  document: Page;
}

const store: Library = library(process.cwd());

interface BuildData {
  documents: Page[];
  pagination: { data: string; size: number; alias: string };
  permalink(input: TemplateData): string;
}

export function data(): BuildData {
  const documents: Page[] = [];

  function collect(site: Site, nodes: PageNode[]): void {
    for (const node of nodes) {
      if (node.children) collect(site, node.children);
      else documents.push({ site, path: node.path });
    }
  }
  for (const site of store.sites()) collect(site, store.tree(site.id));
  return {
    documents,
    pagination: { data: 'documents', size: 1, alias: 'document' },
    permalink: ({ document: { site, path } }: TemplateData): string =>
      (site.id === 'default' ? '' : 'sites/' + site.id + '/') + path,
  };
}

export function render({ document: { site, path } }: TemplateData): string {
  const { body, layout } = store.read(site.id, path);
  const html: string = renderLayout(njk, {
    site,
    path,
    body,
    layout,
    templates: layout ? store.templates(site.id) : {},
  });
  return withStyles(html, store.styles(site.id));
}
