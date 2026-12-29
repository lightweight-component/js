import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { pageApi } from './server.ts';

export default defineConfig({
  root: 'web',
  optimizeDeps: { include: ['nunjucks/browser/nunjucks.js'] },
  resolve: {
    dedupe: [
      'vue',
      'prettier',
      'codemirror',
      '@codemirror/state',
      '@codemirror/view',
      '@codemirror/commands',
      '@codemirror/lang-html',
      '@codemirror/lang-javascript',
    ],
  },
  server: {
    host: '127.0.0.1',
    port: 8081,
    cors: false,
    fs: { allow: [resolve('.')] },
  },
  plugins: [
    vue(),
    {
      name: 'aj-page',
      configureServer(server): void {
        server.middlewares.use(pageApi(resolve('.')));
      },
    },
  ],
});
