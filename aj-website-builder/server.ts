import { apiMessage as i18n } from './api-message.ts';
import { library, type Library } from './library.ts';
import type { IncomingMessage, ServerResponse } from 'node:http';

type PageMiddleware = (req: IncomingMessage, res: ServerResponse, next?: () => void) => Promise<void>;

export function pageApi(root: string): PageMiddleware {
  const store: Library = library(root);
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void = () => {
      res.end();
    }
  ): Promise<void> => {
    if (!req.url?.startsWith('/api/')) return next();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const send = (data: unknown, status = 200): void => {
      res.statusCode = status;
      res.end(JSON.stringify(data));
    };
    try {
      const { pathname, searchParams } = new URL(req.url, 'http://localhost');
      const id: string = searchParams.get('id') || 'default';
      if (req.method === 'GET') {
        if (pathname === '/api/sites') return send(store.sites());
        if (pathname === '/api/templates') return send(store.templates(id));
        if (pathname === '/api/styles') return send(store.styles(id));
        if (pathname === '/api/tree') return send(store.tree(id));
        if (pathname === '/api/page') return send(store.read(id, searchParams.get('path') ?? ''));
      }
      if (pathname !== '/api/library' || req.method !== 'POST') return send(i18n('error.api', '接口不存在'), 404);
      if (
        req.headers.origin !== 'http://' + req.headers.host ||
        req.headers['content-type'] !== 'application/json'
      )
        return send(i18n('error.local', '仅允许本地编辑'), 403);
      let size: number = 0;
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 13 * 1024 * 1024) return send(i18n('error.size', '请求过大'), 413);
        chunks.push(chunk);
      }
      const data: Parameters<typeof store.change>[0] = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      send(store.change(data));
    } catch (e) {
      if (e instanceof Error && 'status' in e && typeof e.status === 'number')
        return send('messageData' in e ? e.messageData : { error: e.message }, e.status);
      if (e instanceof SyntaxError) return send(i18n('error.json', 'JSON 格式错误'), 400);
      console.error(e);
      send(i18n('error.io', '读写失败，请检查目录和文件权限'), 500);
    }
  };
}
