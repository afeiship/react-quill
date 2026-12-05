> For AI agents: the complete documentation index is available at /llms.txt, the full documentation bundle is available at /llms-full.txt.

# ReactQuill

Quill 2 的 React 封装：受控 HTML、可配置工具栏、字数统计与 `blank` 内联格式。

## 基础用法

`value` + `onChange` 是标准受控写法；`children` 会渲染在编辑器下方，适合放输出预览。

```jsx preview
import { useState } from 'react';
import { ReactQuill } from '@jswork/react-quill';

export default () => {
  const [html, setHtml] = useState('<p>Hello <strong>Quill</strong>!</p>');
  return (
    <div>
      <ReactQuill value={html} onChange={setHtml} placeholder="Please input some text.." />
      <pre style={{ marginTop: 12, padding: 12, background: '#f5f5f5', fontSize: 12 }}>
        {html}
      </pre>
    </div>
  );
};
```

## 非受控（defaultValue）

只给初始内容、由编辑器自己维护状态时用 `defaultValue`，`onChange` 仍会吐出最新 HTML。

```jsx preview
import { ReactQuill } from '@jswork/react-quill';

export default () => {
  return (
    <ReactQuill
      defaultValue="<p>Initial content, edit me.</p>"
      onChange={(html) => console.log(html)}
    />
  );
};
```

## 自定义工具栏

`toolbar` 直接透传给 Quill 的 toolbar 模块，格式就是 Quill 的数组写法。这里的 `blank` 是本包注册的自定义格式。

```jsx preview
import { ReactQuill } from '@jswork/react-quill';

export default () => {
  return (
    <ReactQuill
      defaultValue="<p>选中文字试试 <span data-tag='blank'>blank</span> 格式</p>"
      toolbar={[['bold', 'italic', 'underline'], [{ color: [] }], ['blank', 'clean']]}
    />
  );
};
```

## 字数统计与上限

工具栏右侧的计数器由 `maxLength` 控制，`0` 表示关闭。

```jsx preview
import { ReactQuill } from '@jswork/react-quill';

export default () => {
  return <ReactQuill maxLength={20} defaultValue="<p>最多二十个字</p>" />;
};
```

## 受控值外部更新

外部改动 `value` 会同步进编辑器；把 `onChange` 吐出的 HTML 原样回填不会触发重排。

```jsx preview
import { useState } from 'react';
import { ReactQuill } from '@jswork/react-quill';

export default () => {
  const [html, setHtml] = useState('<p>第一段</p>');
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <button type="button" onClick={() => setHtml('<p>第一段</p>')}>
          第一段
        </button>
        <button type="button" onClick={() => setHtml('<p>第二段，<em>斜体</em></p>')}>
          第二段
        </button>
      </div>
      <ReactQuill value={html} onChange={setHtml} />
    </div>
  );
};
```

## API

### [#](#reactquill)ReactQuill



| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| defaultValue | 初始 HTML 内容，只在挂载时应用一次。 | `string | undefined` | `-` |
| value | 受控 HTML 内容。与编辑器当前内容不一致时替换编辑器内容。 | `string | undefined` | `-` |
| onChange | 编辑内容变化时回调，参数为语义化 HTML（空格已还原、颜色为 hex）。 | `((html: string) => void) | undefined` | `-` |
| className | 追加到根节点的 className。 | `string | undefined` | `''` |
| toolbar | 传给 Quill toolbar 模块的工具栏配置。 | `ToolbarConfig | undefined` | `[['bold', 'italic', 'underline', 'strike'], [{ color: [] }, { background: [] }], [{ align: [] }]]` |
| maxLength | 工具栏字数上限，`0` 表示关闭计数。 | `number | undefined` | `500` |
| placeholder | 内容为空时的占位文案。 | `string | undefined` | `-` |
| children | 编辑器下方的附加内容（如输出预览区）。 | `ReactNode` | `-` |


## 样式

样式是独立产物，需要自己引入：

```ts
import '@jswork/react-quill/style.css';
```

`dist/style.css` 已经内联了 Quill snow 主题（来自 `quill@2` 的 `dist/quill.snow.css`），不再需要单独引主题。想换主题时，自己引 `quill.core.css` + 目标主题，再覆盖 `.react-quill` 下的规则。

内部结构：

| 选择器                             | 作用                                      |
| ------------------------------- | --------------------------------------- |
| `.react-quill`                  | 根节点（同时带 `data-component="react-quill"`） |
| `.ql-toolbar .ql-counter`       | 工具栏字数统计                                 |
| `.ql-editor [data-tag='blank']` | `blank` 格式高亮                            |
