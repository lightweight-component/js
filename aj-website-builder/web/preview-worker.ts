import njk from 'nunjucks/browser/nunjucks.js';
import { renderLayout } from '../layout.ts';
import type { PreviewData } from './types.ts';

self.onmessage = ({ data }: MessageEvent<PreviewData>): void => {
  try {
    self.postMessage({ html: renderLayout(njk, data) });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};
