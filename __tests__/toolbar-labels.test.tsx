import { describe, expect, test } from '@rstest/core';
import { render, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ReactQuill } from '../src';

const renderQuill = async (ui: ReactElement) => {
  const utils = render(ui);
  await waitFor(() => expect(utils.container.querySelector('.ql-editor')).not.toBeNull());
  return utils;
};

const boldButton = (container: HTMLElement) =>
  container.querySelector('button.ql-bold') as HTMLButtonElement;

const colorLabel = (container: HTMLElement) =>
  container.querySelector('.ql-color .ql-picker-label') as HTMLElement;

describe('toolbar labels', () => {
  test('默认开启：按钮与 picker 挂文字标签、title 与 aria-label', async () => {
    const { container } = await renderQuill(
      <ReactQuill
        toolbar={[
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['align', 'clean', 'blank'],
        ]}
      />,
    );

    const bold = boldButton(container);
    expect(bold.querySelector('.ql-label-text')).toHaveTextContent('粗体');
    expect(bold).toHaveClass('ql-labeled');
    expect(bold).toHaveAttribute('title', '粗体');
    expect(bold).toHaveAttribute('aria-label', '粗体');

    const color = colorLabel(container);
    expect(color.querySelector('.ql-label-text')).toHaveTextContent('字色');
    expect(color).toHaveAttribute('title', '字色');
    expect(color).toHaveAttribute('aria-label', '字色');

    const ordered = container.querySelector('button.ql-list[value="ordered"]');
    const bullet = container.querySelector('button.ql-list[value="bullet"]');
    expect(ordered?.querySelector('.ql-label-text')).toHaveTextContent('有序');
    expect(bullet?.querySelector('.ql-label-text')).toHaveTextContent('无序');

    const blank = container.querySelector('button.ql-blank');
    expect(blank?.querySelector('.ql-label-text')).toHaveTextContent('插空');
  });

  test('对象映射与内置表合并，只覆盖列出的格式', async () => {
    const { container } = await renderQuill(
      <ReactQuill toolbarLabels={{ color: '字体颜色' }} />,
    );

    expect(colorLabel(container).querySelector('.ql-label-text')).toHaveTextContent('字体颜色');
    expect(boldButton(container).querySelector('.ql-label-text')).toHaveTextContent('粗体');
  });

  test('false 关闭：不注入标签，也不覆盖 Quill 原生 title 与 aria-label', async () => {
    const { container } = await renderQuill(<ReactQuill toolbarLabels={false} />);

    expect(container.querySelector('.ql-label-text')).not.toBeInTheDocument();
    expect(boldButton(container)).not.toHaveAttribute('title');
    expect(boldButton(container)).toHaveAttribute('aria-label', 'bold');
  });

  test('从开启改为关闭时清除注入的标签，并恢复 Quill 原生 aria-label', async () => {
    const { container, rerender } = await renderQuill(<ReactQuill toolbarLabels />);
    expect(container.querySelector('.ql-label-text')).toBeInTheDocument();

    rerender(<ReactQuill toolbarLabels={false} />);
    expect(container.querySelector('.ql-label-text')).not.toBeInTheDocument();
    expect(boldButton(container)).not.toHaveAttribute('title');
    expect(boldButton(container)).toHaveAttribute('aria-label', 'bold');
  });
});
