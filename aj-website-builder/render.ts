import type { Site, SheetFile } from './web/types.ts';

export const pageStyle: string = `
  body { margin: auto; padding: 54px 7% 80px; max-width: 780px; color: #222a3c;
    font: 16px/1.95 system-ui, "Microsoft YaHei", sans-serif; overflow-wrap: anywhere }
  h1, h2 { line-height: 1.4; letter-spacing: .025em }
  h1 { font-size: clamp(26px, 4vw, 38px); margin: 12px 0 }
  h2 { font-size: 23px; margin: 28px 0 12px }
  p { margin: 10px 0 }
  img, svg { max-width: 100%; height: auto }
  a { color: #604add }
  blockquote { margin: 24px 0; padding-left: 18px; border-left: 3px solid #8874ec }
`;

// 每个文件独立嵌入，保持 @import 顺序，阻止 CSS 字符串提前关闭 style。
export function withStyles(html: string, sheets: Pick<SheetFile, 'body'>[] = []): string {
  if (!sheets.length) return html;
  const tags: string = sheets
    .map(
      ({ body }) => '<style>' + body.replace(/<\/style/gi, (match) => '<\\/' + match.slice(2)) + '</style>'
    )
    .join('\n');
  if (/<\/head\s*>/i.test(html)) return html.replace(/<\/head\s*>/i, (end) => tags + '\n' + end);
  if (/<body\b/i.test(html)) return html.replace(/<body\b/i, (start) => tags + '\n' + start);
  return html.replace(/<html\b[^>]*>/i, (start) => start + '<head>' + tags + '</head>');
}

export function renderPage(
  html: string,
  site: Site = { id: 'default', name: '本地站点' },
  path = 'index.html'
): string {
  const page: string = path === 'index.html' ? '首页' : path.split('/').pop()!.slice(0, -5);
  const title: string = (site.id === 'default' && site.name === '本地站点' ? page : page + ' · ' + site.name)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>${pageStyle}</style>
</head>
<body>${html}</body>
</html>`;
}
