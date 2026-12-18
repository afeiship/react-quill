# react-quill

> Quill 2 editor as a controlled React component with toolbar, counter and blank blot.

[![version][version-image]][version-url]
[![license][license-image]][license-url]
[![download][download-image]][download-url]

rslib 打包，Rspress 出文档与可交互 demo，Rstest 跑测试。

## installation

```shell
pnpm add @jswork/react-quill quill classnames
```

## usage

```tsx
import { useState } from 'react';
import { ReactQuill } from '@jswork/react-quill';
import '@jswork/react-quill/style.css';

function App() {
  const [html, setHtml] = useState('<p>Hello <strong>Quill</strong>!</p>');

  return (
    <div>
      <ReactQuill value={html} onChange={setHtml} placeholder="Please input some text.." />
      <pre>{html}</pre>
    </div>
  );
}
```

- `value` / `defaultValue` 是 HTML，`onChange` 也吐 HTML（`&nbsp;` 已还原、颜色已归一成 hex）。
- `toolbar` 透传 Quill 的 toolbar 配置，`blank` 是本包注册的自定义格式。
- `maxLength` 控制工具栏字数统计，`0` 关闭。
- `blank` 空位有格式黏性：光标贴在空位末尾时按 `→` / `↓` 会自动释放该格式（空格不绑定，避免拆开 `look after` 这类词组）。传 `autoReleaseBlank={false}` 可关掉。
- `dist/style.css` 已内联 Quill snow 主题，组件 JS 不注入任何 CSS。

## 命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | Rspress 文档站开发服务器（改 `src` 即时热更新，端口 4321） |
| `pnpm build` | 构建库（ESM + d.ts + `dist/style.css`） |
| `pnpm build:watch` | 监听模式构建库 |
| `pnpm test` / `pnpm test:watch` | Rstest + Testing Library |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm docs:build` | 构建静态文档站到 `doc_build/` |
| `pnpm docs:preview` | 本地预览 `doc_build/` |
| `pnpm release` | release-it 发版（打 tag + GitHub Release） |

## 结构

```text
├── src/
│   ├── react-quill.tsx   组件本体 + props 定义
│   ├── plugins/          counter / blank-blot
│   ├── style.css         Quill 主题 + 组件样式（独立产物）
│   └── index.tsx         对外出口
├── __sites__/            Rspress 文档站
├── __tests__/            rstest 用例
├── docs/                 AI 协作产出的 markdown，不参与构建
├── rslib.config.ts       库构建
└── rspress.config.ts     文档站
```

## license

Code released under [the MIT license](https://github.com/afeiship/react-quill/blob/main/LICENSE.txt).

[version-image]: https://img.shields.io/npm/v/@jswork/react-quill
[version-url]: https://npmjs.org/package/@jswork/react-quill

[license-image]: https://img.shields.io/npm/l/@jswork/react-quill
[license-url]: https://github.com/afeiship/react-quill/blob/main/LICENSE.txt

[download-image]: https://img.shields.io/npm/dm/@jswork/react-quill
[download-url]: https://www.npmjs.com/package/@jswork/react-quill