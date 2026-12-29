declare module 'nunjucks/browser/nunjucks.js' {
  import njk from 'nunjucks';
  export default njk;
}

declare module '@11ty/eleventy' {
  export default class Eleventy {
    toJSON(): Promise<Array<{ outputPath: string; content: string }>>;
  }
}

declare module 'view-ui-plus/dist/locale/*.js' {
  const messages: Record<string, unknown>;
  export default messages;
}
