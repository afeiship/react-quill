import { describe, expect, test } from '@rstest/core';
import { render, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ReactQuill } from '../src';

const renderQuill = async (ui: ReactElement) => {
  const utils = render(ui);
  await waitFor(() => expect(utils.container.querySelector('.ql-editor')).not.toBeNull());
  return utils;
};

describe('blank blot', () => {
  test('quill 加载后注册了 blank 格式与工具栏图标', async () => {
    await renderQuill(<ReactQuill />);
    const Quill = (await import('quill')).default;
    const BlankBlot = Quill.import('formats/blank') as {
      blotName: string;
      tagName: string;
      create: () => HTMLElement;
      formats: (node: HTMLElement) => boolean | undefined;
    };
    expect(BlankBlot.blotName).toBe('blank');
    expect(BlankBlot.tagName.toUpperCase()).toBe('SPAN');

    const node = BlankBlot.create();
    expect(node.getAttribute('data-tag')).toBe('blank');
    expect(BlankBlot.formats(node)).toBe(true);
    expect(BlankBlot.formats(document.createElement('span'))).toBeUndefined();

    const icons = Quill.import('ui/icons') as Record<string, string>;
    expect(icons.blank).toContain('<svg');
    expect(icons.blank).toContain('stroke-dasharray="2 2"');
  });
});

describe('counter module', () => {
  test('maxLength 可自定义', async () => {
    const { container } = await renderQuill(
      <ReactQuill maxLength={10} defaultValue="<p>hello</p>" />,
    );
    await waitFor(() =>
      expect(container.querySelector('.ql-toolbar .ql-counter')).toHaveTextContent('5/10'),
    );
  });

  test('maxLength 为 0 时关闭计数', async () => {
    const { container } = await renderQuill(
      <ReactQuill maxLength={0} defaultValue="<p>hello</p>" />,
    );
    expect(container.querySelector('.ql-toolbar .ql-counter')).not.toBeInTheDocument();
  });

  test('默认上限 500，并随内容更新', async () => {
    const { container } = await renderQuill(<ReactQuill defaultValue="<p>hello</p>" />);
    const counter = container.querySelector('.ql-toolbar .ql-counter') as HTMLElement;
    await waitFor(() => expect(counter).toHaveTextContent('5/500'));

    const paragraph = container.querySelector('.ql-editor p') as HTMLElement;
    paragraph.textContent = 'hello world';

    await waitFor(() => expect(counter).toHaveTextContent('11/500'));
  });
});