import { describe, expect, test } from '@rstest/core';
import { render, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ReactQuill } from '../src';

const renderQuill = async (ui: ReactElement) => {
  const utils = render(ui);
  await waitFor(() => expect(utils.container.querySelector('.ql-editor')).not.toBeNull());
  // 标签注入紧跟 Quill 初始化，等一帧让 .ql-label-text 落地
  await waitFor(() =>
    expect(utils.container.querySelectorAll('.ql-toolbar [data-ql-label]').length).toBeGreaterThanOrEqual(0),
  );
  return utils;
};

const labelText = (container: HTMLElement, format: string) => {
  const button = container.querySelector(`.ql-toolbar .ql-${format}`);
  return button?.querySelector('.ql-label-text')?.textContent ?? null;
};

describe('工具栏图标文字标签', () => {
  test('默认关闭时不注入任何文字', async () => {
    const { container } = await renderQuill(<ReactQuill />);
    expect(container.querySelector('.ql-toolbar [data-ql-label]')).toBeNull();
    expect(container.firstElementChild).not.toHaveClass('react-quill--labels');
  });

  test('true 时给全部内置格式注入默认中文文案', async () => {
    const { container } = await renderQuill(<ReactQuill toolbarLabels />);
    expect(labelText(container, 'bold')).toBe('粗体');
    expect(labelText(container, 'italic')).toBe('斜体');
    expect(labelText(container, 'strike')).toBe('删除线');
    expect(container.firstElementChild).toHaveClass('react-quill--labels');
  });

  test('简洁映射对象只给列出的格式加标签，文案由调用方给定', async () => {
    const { container } = await renderQuill(
      <ReactQuill toolbarLabels={{ bold: '加粗 B', color: '字色 A' }} />,
    );
    expect(labelText(container, 'bold')).toBe('加粗 B');
    expect(labelText(container, 'italic')).toBeNull();
    expect(labelText(container, 'underline')).toBeNull();
    // color 是 picker，文字应注入到 .ql-picker-label 里
    const colorText = container.querySelector('.ql-toolbar .ql-color .ql-picker-label .ql-label-text');
    expect(colorText).toHaveTextContent('字色 A');
  });

  test('picker（background / align）也能注入文字', async () => {
    const { container } = await renderQuill(
      <ReactQuill toolbarLabels={{ background: '底色', align: '对齐' }} />,
    );
    expect(
      container.querySelector('.ql-toolbar .ql-background .ql-picker-label .ql-label-text'),
    ).toHaveTextContent('底色');
    expect(
      container.querySelector('.ql-toolbar .ql-align .ql-picker-label .ql-label-text'),
    ).toHaveTextContent('对齐');
  });

  test('高级写法 labels + collapseBelow：文案覆盖默认且折叠阈值生效', async () => {
    const { container } = await renderQuill(
      <ReactQuill toolbarLabels={{ labels: { bold: 'B 粗体' }, collapseBelow: 99999 }} />,
    );
    expect(labelText(container, 'bold')).toBe('B 粗体');
    // happy-dom 的 matchMedia 命中 (max-width: 99999px)，应挂上折叠 class
    expect(container.firstElementChild).toHaveClass('react-quill--labels-collapsed');
  });

  test('formatToolbarLabels 重复调用是幂等的', async () => {
    const { container, rerender } = await renderQuill(
      <ReactQuill toolbarLabels={{ bold: '粗体' }} />,
    );
    expect(container.querySelectorAll('.ql-toolbar .ql-bold .ql-label-text')).toHaveLength(1);
    rerender(<ReactQuill toolbarLabels={{ bold: '粗体' }} />);
    await waitFor(() =>
      expect(container.querySelectorAll('.ql-toolbar .ql-bold .ql-label-text')).toHaveLength(1),
    );
  });

  test('toolbarLabels 从开启改为关闭时清除已注入文字', async () => {
    const { container, rerender } = await renderQuill(<ReactQuill toolbarLabels />);
    expect(container.querySelectorAll('.ql-toolbar [data-ql-label]').length).toBeGreaterThan(0);
    rerender(<ReactQuill toolbarLabels={false} />);
    await waitFor(() => expect(container.querySelector('.ql-toolbar [data-ql-label]')).toBeNull());
    expect(container.firstElementChild).not.toHaveClass('react-quill--labels');
  });
});
