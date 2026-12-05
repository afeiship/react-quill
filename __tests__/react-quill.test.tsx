import { describe, expect, test } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { ReactQuill } from '../src';

describe('ReactQuill 基础渲染', () => {
  test('根节点带 data-component 与默认 className', () => {
    const { container } = render(<ReactQuill>hello</ReactQuill>);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-component', 'react-quill');
    expect(root).toHaveClass('react-quill');
    expect(screen.getByText('hello')).toBeInTheDocument();
  });

  test('className 会与默认类名合并', () => {
    const { container } = render(<ReactQuill className="custom-class">test</ReactQuill>);
    expect(container.firstElementChild).toHaveClass('react-quill', 'custom-class');
  });

  test('其余属性透传到根节点', () => {
    render(<ReactQuill id="custom-id" data-role="test" />);
    expect(document.getElementById('custom-id')).toHaveAttribute('data-role', 'test');
  });

  test('不允许覆盖 data-component', () => {
    const { container } = render(<ReactQuill data-component="custom" />);
    expect(container.firstElementChild).toHaveAttribute('data-component', 'react-quill');
  });

  test('版本号在构建期注入，运行时是字符串', () => {
    expect(typeof (ReactQuill as { version?: string }).version).toBe('string');
  });
});