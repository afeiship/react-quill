// 工具栏图标提示：基于 Tippy.js 给 Quill 生成的按钮 / picker 挂上 hover、focus 提示，
// 不改工具栏结构，也不追加可见文字。
import * as tippyModule from 'tippy.js';
import type { Instance, Props } from 'tippy.js';

type Tippy = (target: Element, props?: Partial<Props>) => Instance;
const tippy = ((tippyModule as { default?: Tippy }).default ?? tippyModule) as Tippy;

/** 提示文案键为 Quill 格式名；list 用 `list:ordered` / `list:bullet` 区分。 */
const TOOLTIP_LABELS: Record<string, string> = {
  bold: '粗体',
  italic: '斜体',
  underline: '下划线',
  strike: '删除线',
  color: '字色',
  background: '底色',
  align: '对齐',
  list: '列表',
  'list:ordered': '有序列表',
  'list:bullet': '无序列表',
  blockquote: '引用',
  'code-block': '代码块',
  code: '行内代码',
  link: '链接',
  image: '图片',
  video: '视频',
  clean: '清除格式',
  blank: '插空',
  indent: '缩进',
  direction: '方向',
};

/** Quill 内部辅助 class，不是格式名。 */
const HELPER_CLASSES = new Set([
  'ql-picker',
  'ql-color-picker',
  'ql-icon-picker',
  'ql-active',
  'ql-expanded',
  'ql-selected',
]);

/** 自带文字的 picker（header / font / size）不再重复弹提示。 */
const SELF_LABELED_PICKERS = new Set(['header', 'font', 'size']);

const getFormatName = (element: Element): string | undefined => {
  for (const cls of Array.from(element.classList)) {
    if (!cls.startsWith('ql-') || HELPER_CLASSES.has(cls)) continue;
    const format = cls.slice(3);
    if (format) return format;
  }
  return undefined;
};

/**
 * 给工具栏控件挂载 tooltip，返回清理函数；重复调用前由调用方销毁上一批实例。
 */
export const attachToolbarTooltips = (toolbar: HTMLElement): (() => void) => {
  const instances: Instance[] = [];

  toolbar.querySelectorAll<HTMLElement>('button, .ql-picker').forEach((control) => {
    const format = getFormatName(control);
    if (!format || SELF_LABELED_PICKERS.has(format)) return;

    const value = control.getAttribute('value');
    const formatKeys = value ? [`${format}:${value}`, format] : [format];
    const content = formatKeys.map((key) => TOOLTIP_LABELS[key]).find((candidate) => candidate);
    if (!content) return;

    // picker 的可聚焦触发点是 .ql-picker-label
    const host = control.classList.contains('ql-picker')
      ? (control.querySelector('.ql-picker-label') ?? control)
      : control;

    const instance = tippy(host, {
      content,
      placement: 'top',
      arrow: true,
      animation: false,
      delay: [100, 0],
      offset: [0, 8],
      maxWidth: 160,
      trigger: 'mouseenter focus',
      touch: false,
      appendTo: () => document.body,
      theme: 'react-quill',
    });
    instances.push(instance);
  });

  return () => {
    instances.forEach((instance) => instance.destroy());
  };
};
