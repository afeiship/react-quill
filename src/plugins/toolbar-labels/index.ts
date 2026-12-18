// 工具栏图标文字标签：Quill 只生成 ql-* 按钮/picker，这里按格式名往里注入文字节点。
// 不改动 ToolbarConfig，也不依赖 Quill 内部重绘（格式切换只切 ql-active class）。

/** 内置中文文案。键为 Quill 格式名（即 ql-* 的 class 后缀）。 */
export const DEFAULT_TOOLBAR_LABELS: Record<string, string> = {
  bold: '粗体',
  italic: '斜体',
  underline: '下划线',
  strike: '删除线',
  color: '字色',
  background: '底色',
  align: '对齐',
  header: '标题',
  font: '字体',
  size: '字号',
  list: '列表',
  ordered: '有序',
  bullet: '无序',
  blockquote: '引用',
  'code-block': '代码',
  code: '代码',
  link: '链接',
  image: '图片',
  video: '视频',
  clean: '清除',
  blank: '空位',
  indent: '缩进',
  direction: '方向',
};

/**
 * 这些 picker 的 label 本身就带文字（如 "Normal" / "Sans Serif"），
 * 默认注入会重复；仅在用户显式写进映射时才加。
 */
const SELF_LABELED_PICKERS = new Set(['header', 'font', 'size']);

/** Quill 内部用的辅助 class，不是格式名。 */
const HELPER_CLASSES = new Set([
  'ql-picker',
  'ql-color-picker',
  'ql-icon-picker',
  'ql-active',
  'ql-expanded',
  'ql-selected',
]);

export interface ToolbarLabelsOptions {
  /** 格式名→文案 映射；键即白名单，只显示列出的格式。 */
  labels: Record<string, string>;
  /**
   * 视口宽度小于该值（px）时折叠为纯图标，避免窄屏挤压字数统计。
   * 不传则不折叠。用户也可以用 CSS 自行控制。
   * @default undefined
   */
  collapseBelow?: number;
}

/**
 * - `false` 关闭（默认）
 * - `true` 用全部内置中文文案
 * - `Record<string,string>` 简洁写法：键为格式名（即白名单），值为文案
 * - `ToolbarLabelsOptions` 高级写法：映射 + 窄屏折叠
 */
export type ToolbarLabelsConfig = boolean | Record<string, string> | ToolbarLabelsOptions;

export interface FormatToolbarLabelsOptions {
  /** 组件根节点，用来挂作用域 class。 */
  root: HTMLElement;
  /** Quill 的 toolbar 容器。 */
  toolbar: HTMLElement;
  /** 标签配置。 */
  config: ToolbarLabelsConfig;
}

const LABEL_ATTR = 'data-ql-label';
const ROOT_CLASS = 'react-quill--labels';
const COLLAPSED_CLASS = 'react-quill--labels-collapsed';

interface ResolvedConfig {
  labels: Record<string, string>;
  collapseBelow: number | undefined;
}

/** 带 collapseBelow 键的才是高级写法，否则是「格式名→文案」的简洁映射。 */
const isOptions = (value: Record<string, string> | ToolbarLabelsOptions): value is ToolbarLabelsOptions =>
  'collapseBelow' in value;

const resolveConfig = (config: ToolbarLabelsConfig): ResolvedConfig | null => {
  if (config === false) return null;
  if (config === true) {
    return { labels: { ...DEFAULT_TOOLBAR_LABELS }, collapseBelow: undefined };
  }
  if (isOptions(config)) {
    return {
      labels: { ...DEFAULT_TOOLBAR_LABELS, ...config.labels },
      collapseBelow: config.collapseBelow,
    };
  }
  // 简洁写法：只显示调用方列出的格式，文案完全由调用方给定
  return { labels: { ...config }, collapseBelow: undefined };
};

/** 从 ql-* class 里取格式名，跳过 Quill 的辅助 class。 */
const getFormatName = (element: Element): string | undefined => {
  for (const cls of Array.from(element.classList)) {
    if (!cls.startsWith('ql-') || HELPER_CLASSES.has(cls)) continue;
    const format = cls.slice(3);
    if (format) return format;
  }
  return undefined;
};

const clearLabels = (toolbar: HTMLElement) => {
  toolbar.querySelectorAll(`[${LABEL_ATTR}]`).forEach((node) => node.remove());
  toolbar.querySelectorAll('.ql-labeled').forEach((node) => node.classList.remove('ql-labeled'));
};

const createLabel = (text: string) => {
  const span = document.createElement('span');
  span.className = 'ql-label-text';
  span.setAttribute(LABEL_ATTR, '');
  span.textContent = text;
  return span;
};

/**
 * 给 toolbar 注入文字标签，返回清理函数。
 * 重复调用会先清掉上一次的注入，保证幂等。
 */
export const formatToolbarLabels = ({
  root,
  toolbar,
  config,
}: FormatToolbarLabelsOptions): (() => void) => {
  const resolved = resolveConfig(config);
  clearLabels(toolbar);
  root.classList.remove(ROOT_CLASS, COLLAPSED_CLASS);

  if (!resolved) return () => {};

  root.classList.add(ROOT_CLASS);

  toolbar.querySelectorAll<HTMLElement>('button, .ql-picker').forEach((control) => {
    const format = getFormatName(control);
    if (!format) return;

    // 默认文案是「全部」语义，跳过自带文字的 picker；显式映射时严格按调用方给的键
    if (config === true && SELF_LABELED_PICKERS.has(format)) return;

    const text = resolved.labels[format];
    if (!text) return;

    // picker 的文字要进 .ql-picker-label，展开菜单才不受影响
    const isPicker = control.classList.contains('ql-picker');
    const host = isPicker ? (control.querySelector('.ql-picker-label') ?? control) : control;
    host.appendChild(createLabel(text));
    // 标记在 host 上，CSS 据此把固定 28px 宽度放开为自适应
    host.classList.add('ql-labeled');
  });

  let media: MediaQueryList | null = null;
  const onMediaChange = (event: MediaQueryListEvent) => {
    root.classList.toggle(COLLAPSED_CLASS, event.matches);
  };
  if (
    resolved.collapseBelow !== undefined &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    media = window.matchMedia(`(max-width: ${resolved.collapseBelow}px)`);
    root.classList.toggle(COLLAPSED_CLASS, media.matches);
    media.addEventListener?.('change', onMediaChange);
  }

  return () => {
    clearLabels(toolbar);
    root.classList.remove(ROOT_CLASS, COLLAPSED_CLASS);
    media?.removeEventListener?.('change', onMediaChange);
  };
};
