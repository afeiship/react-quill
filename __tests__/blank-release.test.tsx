import { afterEach, describe, expect, test } from '@rstest/core';
import { cleanup, render, waitFor } from '@testing-library/react';
import Quill from 'quill';
import { ReactQuill } from '../src';
import { attachBlankFormatRelease } from '../src/plugins/blank-blot/release';

// 用假的 quill 实例测判断逻辑与监听挂载：Happy DOM 的 Selection 在 Quill 的
// setNativeRange 路径上会抛 DOMException，真实例的行为放到浏览器里验证。
const makeQuill = (html: string) => {
  const root = document.createElement('div');
  root.contentEditable = 'true';
  root.innerHTML = html;
  document.body.appendChild(root);

  const calls: Array<[string, unknown]> = [];
  const format = (name: string, value: unknown) => {
    calls.push([name, value]);
  };
  return { root, calls, quill: { root, format } as never };
};

const BLANK_HTML = '<p>I <span data-tag="blank">like</span> apples</p>';

const selectEnd = (node: Node) => {
  const offset = node.nodeType === Node.TEXT_NODE ? node.textContent!.length : node.childNodes.length;
  window.getSelection()!.collapse(node, offset);
};

const press = (root: HTMLElement, key: string) =>
  root.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

afterEach(() => {
  // 这里不调 removeAllRanges：Quill 的 uiNode 在 document 上常驻 selectionchange
  // 监听，Happy DOM 的 removeAllRanges 会同步派发事件并让它在空 range 上抛异常。
  // 每个用例自己设置选区，不依赖上一轮残留。
  cleanup();
});

describe('空位格式黏性', () => {
  test('光标在空位末尾时按 → 解除 blank 格式', () => {
    const { root, calls, quill } = makeQuill(BLANK_HTML);
    attachBlankFormatRelease(quill);

    selectEnd(root.querySelector('span[data-tag="blank"]')!.firstChild!);
    press(root, 'ArrowRight');

    expect(calls).toEqual([['blank', false]]);
  });

  test('↓ 同样解除', () => {
    const { root, calls, quill } = makeQuill(BLANK_HTML);
    attachBlankFormatRelease(quill);

    selectEnd(root.querySelector('span[data-tag="blank"]')!.firstChild!);
    press(root, 'ArrowDown');

    expect(calls).toEqual([['blank', false]]);
  });

  test('空位里没有文本节点时也能判断末尾', () => {
    const { root, calls, quill } = makeQuill('<p>I <span data-tag="blank"></span> apples</p>');
    attachBlankFormatRelease(quill);

    selectEnd(root.querySelector('span[data-tag="blank"]')!);
    press(root, 'ArrowRight');

    expect(calls).toEqual([['blank', false]]);
  });

  test('← 与空格不解除（否则 look after 会被拆开）', () => {
    const { root, calls, quill } = makeQuill(BLANK_HTML);
    attachBlankFormatRelease(quill);

    selectEnd(root.querySelector('span[data-tag="blank"]')!.firstChild!);
    press(root, 'ArrowLeft');
    press(root, ' ');

    expect(calls).toEqual([]);
  });

  test('光标在空位中间时不解除，可以继续在空位里编辑', () => {
    const { root, calls, quill } = makeQuill(BLANK_HTML);
    attachBlankFormatRelease(quill);

    window.getSelection()!.collapse(root.querySelector('span[data-tag="blank"]')!.firstChild!, 2);
    press(root, 'ArrowRight');

    expect(calls).toEqual([]);
  });

  test('光标在空位外时不处理', () => {
    const { root, calls, quill } = makeQuill(BLANK_HTML);
    attachBlankFormatRelease(quill);

    selectEnd(root.querySelector('p')!.lastChild!);
    press(root, 'ArrowRight');

    expect(calls).toEqual([]);
  });

  test('选区非折叠时（选中一段文字）不处理', () => {
    const { root, calls, quill } = makeQuill(BLANK_HTML);
    attachBlankFormatRelease(quill);

    const textNode = root.querySelector('span[data-tag="blank"]')!.firstChild!;
    window.getSelection()!.setBaseAndExtent(textNode, 0, textNode, 4);
    press(root, 'ArrowRight');

    expect(calls).toEqual([]);
  });

  test('调用返回的函数即解除监听', () => {
    const { root, calls, quill } = makeQuill(BLANK_HTML);
    const detach = attachBlankFormatRelease(quill);

    detach();
    selectEnd(root.querySelector('span[data-tag="blank"]')!.firstChild!);
    press(root, 'ArrowRight');

    expect(calls).toEqual([]);
  });
});
describe('组件接线', () => {
  // 只验证「属性 → 监听挂载 → 命中条件时调 quill.format('blank', false)」这条链路。
  // 不真的执行 format：它会走 Quill 的 setNativeRange，Happy DOM 同步派发
  // selectionchange，Quill 的 uiNode 监听会拿到空 range 抛 DOMException。
  const mount = async (props: Record<string, unknown> = {}) => {
    const utils = render(<ReactQuill defaultValue={BLANK_HTML} toolbar={[['blank']]} {...props} />);
    await waitFor(() => expect(utils.container.querySelector('.ql-editor')).not.toBeNull());
    const editorEl = utils.container.querySelector('.ql-editor') as HTMLElement;
    const quill = Quill.find(editorEl.parentElement as HTMLElement) as Quill;

    const calls: Array<[string, unknown]> = [];
    quill.format = ((name: string, value: unknown) => {
      calls.push([name, value]);
      return null as never;
    }) as Quill['format'];

    return { quill, calls, container: utils.container };
  };

  const caretToBlankEnd = (container: HTMLElement) => {
    const span = container.querySelector('span[data-tag="blank"]')!;
    window.getSelection()!.collapse(span.firstChild!, span.textContent!.length);
  };

  test('默认在光标贴空位末尾时解除格式', async () => {
    const { quill, calls, container } = await mount();
    caretToBlankEnd(container);

    quill.root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(calls).toEqual([['blank', false]]);
  });
});
