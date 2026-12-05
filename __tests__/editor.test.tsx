import { describe, expect, test } from '@rstest/core';
import { render, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ReactQuill } from '../src';

// Quill 在 effect 里异步加载，挂载后要等 .ql-editor 出现
const renderQuill = async (ui: ReactElement) => {
  const utils = render(ui);
  await waitFor(() => expect(utils.container.querySelector('.ql-editor')).not.toBeNull());
  return utils;
};

const getEditor = (container: HTMLElement) => container.querySelector('.ql-editor') as HTMLElement;

describe('编辑器挂载与工具栏', () => {
  test('挂载 snow 主题编辑器与默认工具栏', async () => {
    const { container } = await renderQuill(<ReactQuill />);
    expect(container.querySelector('.ql-container.ql-snow')).toBeInTheDocument();
    expect(container.querySelector('.ql-toolbar button.ql-bold')).toBeInTheDocument();
    expect(container.querySelector('.ql-toolbar .ql-color')).toBeInTheDocument();
  });

  test('placeholder 只传给 Quill，不落到包裹节点上', async () => {
    const { container } = await renderQuill(<ReactQuill placeholder="Type something..." />);
    expect(getEditor(container)).toHaveAttribute('data-placeholder', 'Type something...');
    expect(container.firstElementChild).not.toHaveAttribute('placeholder');
  });

  test('toolbar 属性可替换默认工具栏', async () => {
    const { container } = await renderQuill(
      <ReactQuill toolbar={[['italic'], ['blank', 'clean']]} />,
    );
    expect(container.querySelector('.ql-toolbar button.ql-italic')).toBeInTheDocument();
    expect(container.querySelector('.ql-toolbar button.ql-blank')).toBeInTheDocument();
    expect(container.querySelector('.ql-toolbar button.ql-clean')).toBeInTheDocument();
    expect(container.querySelector('.ql-toolbar button.ql-bold')).not.toBeInTheDocument();
  });
});

describe('内容与回调', () => {
  test('defaultValue 在挂载时应用', async () => {
    const { container } = await renderQuill(
      <ReactQuill defaultValue="<p>Hello <strong>Quill</strong></p>" />,
    );
    const editor = getEditor(container);
    expect(editor.textContent).toBe('Hello Quill');
    expect(editor.querySelector('strong')).toHaveTextContent('Quill');
  });

  test('onChange 输出语义化 HTML（&nbsp; 已还原）', async () => {
    const calls: string[] = [];
    const { container } = await renderQuill(
      <ReactQuill defaultValue="<p>before</p>" onChange={(html) => calls.push(html)} />,
    );
    calls.length = 0;

    const paragraph = getEditor(container).querySelector('p') as HTMLElement;
    paragraph.textContent = 'after';

    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    const html = calls.at(-1) as string;
    expect(html).toContain('after');
    expect(html).not.toContain('&nbsp;');
  });

  test('onChange 把 rgb() 还原成 hex', async () => {
    const calls: string[] = [];
    const { container } = await renderQuill(
      <ReactQuill
        defaultValue="<p><span style='color: #ff5500'>colored</span></p>"
        onChange={(html) => calls.push(html)}
      />,
    );
    calls.length = 0;

    const span = getEditor(container).querySelector('span') as HTMLElement;
    span.textContent = 'changed';

    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    const html = calls.at(-1) as string;
    expect(html).toContain('color: #ff5500');
    expect(html).not.toContain('rgb(');
  });
});

describe('value 受控同步', () => {
  test('value 作为初始内容', async () => {
    const { container } = await renderQuill(<ReactQuill value="<p>controlled content</p>" />);
    expect(getEditor(container).textContent).toBe('controlled content');
  });

  test('同时提供 value 与 defaultValue 时 value 优先', async () => {
    const { container } = await renderQuill(<ReactQuill value="<p>val</p>" defaultValue="<p>def</p>" />);
    expect(getEditor(container).textContent).toBe('val');
  });

  test('外部 value 变化时同步进编辑器', async () => {
    const { rerender, container } = await renderQuill(<ReactQuill value="<p>first</p>" />);
    rerender(<ReactQuill value="<p>second</p>" />);
    await waitFor(() => expect(getEditor(container).textContent).toBe('second'));
  });

  test('回填自己吐出的 html 不会重复触发 onChange', async () => {
    const calls: string[] = [];
    const { container, rerender } = await renderQuill(
      <ReactQuill defaultValue="<p>before</p>" onChange={(html) => calls.push(html)} />,
    );

    const paragraph = getEditor(container).querySelector('p') as HTMLElement;
    paragraph.textContent = 'after';
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    const emitted = calls.at(-1) as string;
    expect(emitted).toContain('after');

    // 把吐出的 html 作为受控值回填：守卫应跳过 paste，不再回调
    calls.length = 0;
    rerender(<ReactQuill value={emitted} onChange={(html) => calls.push(html)} />);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(calls).toHaveLength(0);
    expect(getEditor(container).textContent).toBe('after');
  });
});