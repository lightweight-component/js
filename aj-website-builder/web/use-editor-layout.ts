import { reactive, toRefs, watch, type ToRefs } from 'vue';

const layoutKey: string = 'aj-builder.layout';

interface EditorLayout {

  /** 站点文件、工具和属性面板是否展开。 */
  left: boolean;
  right: boolean;
  bottom: boolean;

  /** 左栏宽度（像素）。 */
  leftWidth: number;

  /** 文件树在左栏中的高度比例。 */
  fileRatio: number;

  /** 右栏宽度和属性检查器高度（像素）。 */
  toolsWidth: number;
  inspectorHeight: number;
}

interface LayoutHost {
  innerWidth: number;
  innerHeight: number;
  localStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

function defaults(host: LayoutHost): EditorLayout {
  return {
    left: host.innerWidth >= 760,
    right: host.innerWidth >= 980,
    bottom: host.innerHeight >= 650,
    leftWidth: Math.round(Math.min(268, Math.max(200, host.innerWidth * 0.16))),
    fileRatio: 0.6,
    toolsWidth: 300,
    inspectorHeight: 190,
  };
}

function readLayout(host: LayoutHost): EditorLayout {
  const layout: EditorLayout = defaults(host);
  try {
    const saved: Partial<EditorLayout> | null = JSON.parse(host.localStorage.getItem(layoutKey) ?? 'null');
    if (!saved) return layout;
    for (const key of ['left', 'right', 'bottom'] as const) {
      if (typeof saved[key] === 'boolean') layout[key] = saved[key];
    }
    for (const key of ['leftWidth', 'fileRatio', 'toolsWidth', 'inspectorHeight'] as const) {
      const value: number | undefined = saved[key];
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      if (key === 'fileRatio') layout[key] = Math.min(0.82, Math.max(0.35, value));
      else layout[key] = Math.max(key === 'leftWidth' ? 200 : key === 'toolsWidth' ? 220 : 110, value);
    }

    // 窄屏侧栏悬浮在正文上，避免恢复时两个侧栏相互遮挡。
    if (host.innerWidth < 840 && layout.left && layout.right) layout.right = false;
  } catch {
    // 浏览器禁用存储或旧配置损坏时沿用默认布局。
  }
  return layout;
}

export function useEditorLayout(host: LayoutHost = window): ToRefs<EditorLayout> & {
  saveLayout(): void;
  resetLayout(): void;
} {

  /** 保留同一个响应式对象，重置布局时无需重建编辑器。 */
  const layout: EditorLayout = reactive(readLayout(host));
  const fields: ToRefs<EditorLayout> = toRefs(layout);

  function saveLayout(): void {
    try {
      const value: string = JSON.stringify(layout);
      if (value === JSON.stringify(defaults(host))) host.localStorage.removeItem(layoutKey);
      else host.localStorage.setItem(layoutKey, value);
    } catch {
      // 存储不可用时仍允许本次会话调整面板。
    }
  }

  function resetLayout(): void {
    Object.assign(layout, defaults(host));
    saveLayout();
  }

  // 拖动位置由 Split 在松开鼠标时保存，避免每帧写入存储。
  watch([fields.left, fields.right, fields.bottom], saveLayout);

  return { ...fields, saveLayout, resetLayout };
}
