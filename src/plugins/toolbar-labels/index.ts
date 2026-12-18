// 工具栏文字标签：在 Quill 生成的按钮 / picker 上追加文字 span，并同步写 title 与 aria-label。
// 不改 ToolbarConfig，也不依赖 Quill 内部重绘；被标注控件的定宽放宽只改 style.css 里的少量规则。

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
  'list:ordered': '有序',
  'list:bullet': '无序',
  blockquote: '引用',
  'code-block': '代码',
  code: '代码',
  link: '链接',
  image: '图片',
  video: '视频',
  clean: '清除',
  blank: '插空',
  indent: '缩进',
  direction: '方向',
};

/**
 * - `false` 关闭标签与提示
 * - `true` 用全部内置中文文案
 * - `Record<string, string>` 与内置表合并，只覆盖列出的格式
 */
export type ToolbarLabelsConfig = boolean | Record<string, string>;

const LABEL_ATTR = 'data-ql-label';
const LABELED_CLASS = 'ql-labeled';
const ARIA_SAVE_ATTR = 'data-ql-aria';

/** Quill 内部用的辅助 class，不是格式名。 */
const HELPER_CLASSES = new Set([
  'ql-picker',
  'ql-color-picker',
  'ql-icon-picker',
  'ql-active',
  'ql-expanded',
  'ql-selected',
]);

/** 自带文字的 picker（如 "Normal" / "Sans Serif"），默认不重复加标签；显式映射时除外。 */
const SELF_LABELED_PICKERS = new Set(['header', 'font', 'size']);

export interface FormatToolbarLabelsOptions {
  /** Quill 的 toolbar 容器。 */
  toolbar: HTMLElement;
  /** 标签配置。 */
  config: ToolbarLabelsConfig;
}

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
  toolbar.querySelectorAll(`.${LABELED_CLASS}`).forEach((node) => {
    node.classList.remove(LABELED_CLASS);
    node.removeAttribute('title');
    // Quill 原生会给按钮写 aria-label="格式名"，清理时恢复原值，不把它擦掉
    const savedAria = node.getAttribute(ARIA_SAVE_ATTR);
    if (savedAria !== null) {
      if (savedAria) node.setAttribute('aria-label', savedAria);
      else node.removeAttribute('aria-label');
      node.removeAttribute(ARIA_SAVE_ATTR);
    }
  });
};

/**
 * 给 toolbar 注入文字标签，返回清理函数。
 * 重复调用会先清掉上一次的注入，保证幂等。
 */
export const formatToolbarLabels = ({
  toolbar,
  config,
}: FormatToolbarLabelsOptions): (() => void) => {
  clearLabels(toolbar);

  if (config === false) return () => clearLabels(toolbar);

  const labels =
    config === true ? { ...DEFAULT_TOOLBAR_LABELS } : { ...DEFAULT_TOOLBAR_LABELS, ...config };

  toolbar.querySelectorAll<HTMLElement>('button, .ql-picker').forEach((control) => {
    const format = getFormatName(control);
    if (!format) return;

    // list 按钮靠 value 区分有序 / 无序：优先用 `format:value` 键，回退到 format 键
    const value = control.getAttribute('value');
    const labelKeys = value ? [`${format}:${value}`, format] : [format];

    // 自带文字的 picker 默认跳过；调用方显式写进映射时按显式映射处理
    const explicit =
      typeof config === 'object' && labelKeys.some((key) => config[key] !== undefined);
    if (SELF_LABELED_PICKERS.has(format) && !explicit) return;

    const text = labelKeys.map((key) => labels[key]).find((candidate) => candidate);
    if (!text) return;

    // picker 的文字要进 .ql-picker-label，展开菜单才不受影响
    const isPicker = control.classList.contains('ql-picker');
    const host = isPicker ? (control.querySelector('.ql-picker-label') ?? control) : control;

    const span = document.createElement('span');
    span.className = 'ql-label-text';
    span.setAttribute(LABEL_ATTR, '');
    span.textContent = text;
    host.appendChild(span);

    control.classList.add(LABELED_CLASS);
    host.classList.add(LABELED_CLASS);
    host.setAttribute(ARIA_SAVE_ATTR, host.getAttribute('aria-label') ?? '');
    host.setAttribute('title', text);
    host.setAttribute('aria-label', text);
  });

  return () => clearLabels(toolbar);
};
