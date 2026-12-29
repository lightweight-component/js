import type { Environment, ILoader, Loader, LoaderSource } from 'nunjucks';
import type { PreviewData } from './web/types.ts';
import { renderPage } from './render.ts';

// 仅向 Nunjucks 提供当前站点的内存模板，预览和 11ty 使用相同的数据与加载规则。
export function renderLayout(
  njk: typeof import('nunjucks'),
  { site, path, body, layout, templates }: PreviewData
): string {
  if (!layout) return renderPage(body, site, path);
  const loader: Loader & {
    getSource(name: string): LoaderSource | null;
  } = Object.assign(new njk.Loader(), {
    getSource(name: string): LoaderSource | null {
      if (!Object.hasOwn(templates, name)) return null;
      return { src: templates[name], path: name, noCache: true };
    },
  });

  // Nunjucks 用 null 表示未找到模板，社区类型只声明了成功分支。
  const env: Environment = new njk.Environment(loader as ILoader, {
    autoescape: true,
  });
  const title: string = path === 'index.html' ? '首页' : path.split('/').pop()!.slice(0, -5);
  const result: string = env.render(layout, { site, title, content: body, page: { path, title } });
  return /^\s*(?:<!doctype\s+html[^>]*>\s*)?<html\b/i.test(result) ? result : renderPage(result, site, path);
}
