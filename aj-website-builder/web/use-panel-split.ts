import { computed, onMounted, onUnmounted, ref, type Ref, type WritableComputedRef } from 'vue';

/** iView Split 记录前一块区域的比例，拖动后以像素保留右侧或底部面板的尺寸。 */
export function usePanelSplit(
  axis: 'width' | 'height',
  preferred: Ref<number>,
  minContent: number,
  collapsedSize: () => number | null
): { container: Ref<HTMLElement | undefined>; ratio: WritableComputedRef<number> } {

  /** 分隔控件的外层容器，父面板拖动时也会改变大小。 */
  const container: Ref<HTMLElement | undefined> = ref<HTMLElement>();

  /** 容器当前可用的宽度或高度。 */
  const size: Ref<number> = ref(0);

  /** 折叠和窗口缩放仅调整显示比例，不覆盖用户偏好。 */
  const ratio: WritableComputedRef<number> = computed({
    get(): number {
      if (!size.value) return 1;
      const limit: number = Math.max(size.value - minContent, size.value * 0.4);
      const panel: number = collapsedSize() ?? Math.min(preferred.value, limit);
      return Math.max(0, 1 - panel / size.value);
    },
    set(value: number): void {
      if (collapsedSize() === null) preferred.value = Math.round(size.value * (1 - value));
    },
  });

  const observer: ResizeObserver = new ResizeObserver(([entry]): void => {
    size.value = entry.contentRect[axis];
  });

  onMounted((): void => {
    if (container.value) observer.observe(container.value);
  });
  onUnmounted((): void => observer.disconnect());

  return { container, ratio };
}
