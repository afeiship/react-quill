# AGENTS.md

## Commands

- `pnpm run build` — 构建库（rslib：ESM + d.ts + css）
- `pnpm run dev` — 监听模式构建库
- `pnpm run test` — Rstest + Testing Library
- `pnpm run typecheck` — `tsc --noEmit`
- `pnpm run doc` — Rspress 文档站开发服务器
- `pnpm run doc:build` — 构建静态文档站到 `doc_build/`
- `pnpm run release` — release-it 发版（全局安装，配置在 `.release-it.json`）

## 约定

- `__sites__/` 是 Rspress 文档站源码，`docs/` 只放 AI 产出的 markdown，不参与构建。
- 文档站是 PWA：manifest 与 `sw.js` 在 `__sites__/public/`，`doc:build` 会用 `scripts/stamp.mjs`（`@jswork/build-stamp`）给 html 打构建戳并把同一个 `build_hash` 写进 `sw.js`；升级提示组件在 `__sites__/_pwa-update.tsx`（下划线前缀，避免被当成页面）。
- 单组件库：组件在 `src/react-quill.tsx`，样式固定 `src/style.css`，由 `src/index.tsx` 导出。
- 命名：文件名 kebab-case，组件名 PascalCase，两者都由 `project_name` 推导，不手工改。
- 样式：`src/style.css` 是独立产物，组件里**不要** `import './style.css'`；由 rslib `output.copy` 拷到 `dist/style.css`，文档站用 `globalStyles` 挂载。
- props 的 JSDoc 会被 `@rspress/plugin-api-docgen` 抽成 API 表格，必须写中文说明，默认值用 `@default`。
- 文档用 mdx，demo 写在 ```` ```jsx preview ```` 代码块里，`export default` 一个无 props 的组件。
- 类名前缀统一用包名，并同步写到 `data-component` 上。
- 测试放 `__tests__/`，用 `@rstest/core` 的 `expect/test`，不要引 vitest；`__tests__/rstest.setup.ts` 里已显式 `afterEach(cleanup)`，别删。
- Quill 触碰 `document`，组件里**不能**顶层 `import Quill from 'quill'`（会让文档站 SSG 和 SSR 消费者报 `document is not defined`）：代码里只 `import type`，运行时走 `src/loader.ts` 的 `loadQuill()` 在 effect 里异步加载，插件注册在同一链路里完成。用 `import type { ToolbarConfig }` 拿类型不受影响。
- `src/style.css` 内联了 `quill@2` 的 snow 主题（`output.copy` 不解析 `@import`），升级 quill 时要同步文件头部那一段。

## Docs

- Rslib: https://rslib.rs/llms.txt
- Rsbuild: https://rsbuild.rs/llms.txt
- Rspress: https://rspress.rs/llms.txt
- Rstest: https://rstest.rs/llms.txt