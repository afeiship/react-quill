import { describe, expect, test } from '@rstest/core';
import { render, waitFor } from '@testing-library/react';
import type { ToolbarConfig } from 'quill/modules/toolbar.js';
import { ReactQuill } from '../src';

type TippyHost = HTMLElement & {
  _tippy?: { props: { content?: string } };
};

const contentOf = (element: Element | null | undefined) =>
  (element as TippyHost | null | undefined)?._tippy?.props?.content;

const renderEditor = async (props: Record<string, unknown> = {}) => {
  const utils = render(<ReactQuill {...props} />);
  await waitFor(() => {
    expect(utils.container.querySelector('.ql-toolbar')).toBeInTheDocument();
  });
  return utils;
};

describe('工具栏图标 tooltip', () => {
  test('普通按钮与 color picker 挂载提示文案', async () => {
    const { container } = await renderEditor();

    expect(contentOf(container.querySelector('button.ql-bold'))).toBe('粗体');
    expect(contentOf(container.querySelector('button.ql-italic'))).toBe('斜体');
    expect(contentOf(container.querySelector('.ql-picker.ql-color .ql-picker-label'))).toBe('字色');
    expect(contentOf(container.querySelector('.ql-picker.ql-background .ql-picker-label'))).toBe('底色');
  });

  test('列表与 blank 使用区分后的提示文案', async () => {
    const toolbar: ToolbarConfig = [
      [{ list: 'ordered' }, { list: 'bullet' }],
      ['blank'],
    ];
    const { container } = await renderEditor({ toolbar });

    expect(contentOf(container.querySelector('button.ql-list[value="ordered"]'))).toBe('有序列表');
    expect(contentOf(container.querySelector('button.ql-list[value="bullet"]'))).toBe('无序列表');
    expect(contentOf(container.querySelector('button.ql-blank'))).toBe('插空');
  });

  test('卸载时销毁 tooltip 实例', async () => {
    const { container, unmount } = await renderEditor();
    const bold = container.querySelector<TippyHost>('button.ql-bold');
    expect(bold?._tippy).toBeTruthy();

    unmount();
    expect(bold?._tippy).toBeFalsy();
  });
});
