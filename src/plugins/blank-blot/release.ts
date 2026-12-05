import type Quill from 'quill';

const BLANK_SELECTOR = 'span[data-tag="blank"]';

const closestBlank = (node: Node): HTMLElement | null => {
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
  return (el?.closest(BLANK_SELECTOR) as HTMLElement | null) ?? null;
};

/**
 * 光标是否折叠、且正好落在空位末尾。
 * 空位里没有文本节点时（只有零宽字符或被清空），用 childNodes 数量判断边界。
 */
const caretAtBlankEnd = (): boolean => {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return false;

  const { anchorNode, anchorOffset } = sel;
  if (!anchorNode || !closestBlank(anchorNode)) return false;

  if (anchorNode.nodeType === Node.TEXT_NODE) {
    return anchorOffset >= (anchorNode.nodeValue?.length ?? 0);
  }
  return anchorOffset >= anchorNode.childNodes.length;
};

/**
 * Quill 的内联格式有黏性：光标离开空位后继续输入，新文字仍会被吸进 <span data-tag="blank">。
 * 这里在光标贴着空位末尾时按 → / ↓ 解除待输入格式，让「写答案 → 按 → → 继续写题干」成立。
 * 空格不绑定：否则 "look after" 这类词组答案会被拆到空位外面。
 *
 * 用捕获阶段监听：先于 Quill 自己的 keydown 处理，此时光标还没被方向键移动。
 */
export const attachBlankFormatRelease = (quill: Quill) => {
  const handler = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowDown') return;
    if (!caretAtBlankEnd()) return;
    // 只清掉待输入格式，不拦按键：光标照常离开空位
    quill.format('blank', false);
  };

  quill.root.addEventListener('keydown', handler, true);
  return () => quill.root.removeEventListener('keydown', handler, true);
};