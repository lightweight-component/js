import { apiError, i18n } from './i18n/index.ts';
import type { Ref, ComputedRef } from 'vue';
import { computed, ref, watch } from 'vue';
import { renderPage } from '../render.ts';
import type { Mode, Site, EditorTab, Templates } from './types.ts';

export function usePreview(
  mode: Ref<Mode>,
  current: Ref<EditorTab | undefined>,
  tabs: Ref<EditorTab[]>,
  site: Ref<Site | undefined>,
  templates: Ref<Templates>,
  previewPath: Ref<string>
): { output: Ref<string>; problem: Ref<string> } {

  /** 预览 iframe 的完整 HTML。 */
  const output: Ref<string> = ref('');

  /** 模板加载、渲染或超时错误。 */
  const problem: Ref<string> = ref('');

  /** 仅在预览视图启动渲染任务。 */
  const previewing: ComputedRef<false | EditorTab | undefined> = computed(
    () => mode.value === 'preview' && current.value
  );
  watch(
    [previewing, previewPath, site, templates, () => current.value?.layout, () => current.value?.path],
    async (_, previous, cleanup): Promise<void> => {
      output.value = problem.value = '';
      if (!previewing.value) return;
      const doc: EditorTab = current.value!;
      const path: string = doc.template ? previewPath.value : doc.path;
      const layout: string = doc.template ? doc.path : doc.layout;
      const local: EditorTab | undefined = tabs.value.find((item) => item.path === path);
      let worker: Worker | undefined,
        timer: number | undefined,
        disposed: boolean = false;
      function stop(): void {
        disposed = true;
        worker?.terminate();
        clearTimeout(timer);
      }
      cleanup(stop);
      try {
        let body: string | undefined = local?.body;
        if (body === undefined) {
          const response: Response = await fetch(
            '/api/page?' + new URLSearchParams({ id: site.value!.id, path })
          );
          const data: { body?: string; error?: string } = await response.json();
          if (!response.ok) throw Error(apiError(data));
          body = String(data.body);
        }
        if (disposed) return;
        if (!layout) {
          output.value = renderPage(body, site.value, path);
          return;
        }
        const sources: Templates = { ...templates.value };
        for (const item of tabs.value)
          if (item.template && (item.body !== item.saved || item === doc)) sources[item.path] = item.body;
        worker = new Worker(new URL('./preview-worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }): void => {
          if (disposed) return;
          output.value = data.html || '';
          problem.value = data.error || '';
          stop();
        };
        worker.onerror = (): void => {
          problem.value = i18n('template.previewError', '无法启动模板预览');
          stop();
        };
        timer = window.setTimeout((): void => {
          problem.value = i18n('template.timeout', '渲染超时，请检查模板中的循环或递归引用');
          stop();
        }, 5000);
        worker.postMessage({ site: { ...site.value }, path, body, layout, templates: sources });
      } catch (error) {
        if (!disposed) problem.value = error instanceof Error ? error.message : String(error);
        stop();
      }
    }
  );
  return { output, problem };
}
