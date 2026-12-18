# AGENTS.md

## Commands

- `pnpm run build` — 构建库（rslib：ESM + d.ts + css，输出到 `dist/`）
- `pnpm run build:watch` — 库的 rslib 监听构建
- `pnpm run dev` — Rspress 文档站开发服务器（不是库的 watch 构建），端口 4321
- `pnpm run test` — Rstest + Testing Library，单次运行
- `pnpm run test:watch` — Rstest 监听模式
- `pnpm run typecheck` — `tsc --noEmit`
- `pnpm run docs:build` — 构建静态文档站到 `doc_build/`，再执行 `scripts/stamp.mjs` 注入构建戳
- `pnpm run docs:preview` — 本地预览 `doc_build/`（端口 4321）
- `pnpm run release` — release-it 发版（配置在 `.release-it.json`）

## 约定

- `__sites__/` 是 Rspress 文档站源码，`docs/` 只放 AI 产出的 markdown，不参与构建。
- 单组件库：组件在 `src/react-quill.tsx`，样式固定 `src/style.css`，由 `src/index.tsx` 导出。
- 命名：文件名 kebab-case，组件名 PascalCase，两者都由 `project_name` 推导，不手工改。
- 样式：`src/style.css` 是独立产物，组件里**不要** `import './style.css'`；`bundle:false` 下 rslib 会把 `src/` 里的 CSS 收进构建图并产出 `dist/style.css`，**不要**再配 `output.copy` 拷同一个文件（两个写者并发写同一路径，产物会变成「原文 + 错位重复片段」，postcss 直接报 `Unknown word`）。文档站用 `globalStyles` 挂载。
- 打包元数据：`sideEffects` 必须同时覆盖 `src/plugins/**`（本地/软链）和 `dist/plugins/**`（发布产物）。只写 `src/plugins/**` 时，消费端（Vite 预构建 / rollup）会把 `dist/plugins/*` 判成无副作用而整块 tree-shake 掉，`blank` 格式与 `counter` 模块就都不注册了。发版前用打出来的 tarball 在消费端 `vite build` 一次，确认产物里有 `data-tag` / `ql-counter`。
- props 的 JSDoc 会被 `@rspress/plugin-api-docgen` 抽成 API 表格，必须写中文说明，默认值用 `@default`。
- 文档用 mdx，demo 写在 ```` ```jsx preview ```` 代码块里，`export default` 一个无 props 的组件。文档里的包名 import 通过 Rspress 别名指向 `src/`，改源码即时生效。
- 类名前缀统一用包名，并同步写到 `data-component` 上。
- 测试放 `__tests__/`，用 `@rstest/core` 的全局 `describe/it/expect`（`globals: true`），不要引 vitest；`__tests__/rstest.setup.ts` 里注册 jest-dom matchers 与 `afterEach(cleanup)`，别删。
- Rstest 的 mock 工具是**运行时全局 `rs`**（`rs.fn` / `rs.mocked` / `rs.clearAllMocks`），不要从 `@rstest/core` import `vi`（会得到 undefined）。模块 mock 用 `rs.mock(path, { spy: true })`。
- 文档 demo 使用 Tailwind CSS class 写布局。Tailwind v4 在 `__sites__/tailwind.css` 引入（同时引入 `src/style.css`），`rspress.config.ts` 通过 `globalStyles` 与 `pluginTailwindcss()` 接入。Tailwind 会直接扫描 `.mdx` 文本，因此 class 要写成完整静态字符串，不要拼接。
- 文档站开发/预览端口在 `rspress.config.ts` 的 `builderConfig.server.port` 固定为 4321。
- 版本号由 `rslib.config.ts` 与 `rspress.config.ts` 的 `source.define` 注入 `__PKG_VERSION__`（源码不 import `../package.json`）。
- 部署到 GitHub Pages 项目页时必须设 `DOC_BASE=/react-quill/`：`rspress.config.ts` 用它设置 base 并注入 `__DOC_BASE__`，PWA 的 manifest / icon 绝对路径也依赖它。
- 文档站是 PWA：manifest 与 `sw.js` 在 `__sites__/public/`，`docs:build` 会用 `scripts/stamp.mjs` 给 html 打构建戳并把同一个 `build_hash` 写进 `sw.js`；升级提示组件在 `__sites__/_pwa-update.tsx`（下划线前缀，避免被当成页面）。
- PWA 更新提示依赖 SW 字节变化：`scripts/stamp.mjs` 用 `node:crypto` 对 `doc_build/` 的内容算指纹（排除 `sw.js`、HTML 先剥旧戳再计入）。**不要用 `@jswork/build-stamp` 的 `computeBuildHash`**——它只认 `name-hash.ext`（连字符），而 Rspress 产物是 `name.hash.ext`（点号），会导致指纹恒定、`sw.js` 永不更新。
- CI：`.github/workflows/docs.yml` 在 push `main` 时依次执行 `pnpm install --frozen-lockfile`、`pnpm docs:build`、上传 `doc_build/` 并部署 Pages。脚本名是 `docs:build`，不要写成 `doc:build`。
- 发版：`.release-it.json` 里 `github.releaseNotes` 用 `${latestTag ? latestTag + '...main' : 'HEAD'}` 兼容仓库无 tag 的首次发版；`after:init` 的 `t2k` 会同步 GitHub topics 到 npm keywords，`after:bump` 会跑 `pnpm run build`。
- Quill 触碰 `document`，组件里**不能**顶层 `import Quill from 'quill'`（会让文档站 SSG 和 SSR 消费者报 `document is not defined`）：代码里只 `import type`，运行时走 `src/loader.ts` 的 `loadQuill()` 在 effect 里异步加载，插件注册在同一链路里完成。用 `import type { ToolbarConfig }` 拿类型不受影响。
- 空位（`blank`）的格式黏性在库里兜底：`src/plugins/blank-blot/release.ts` 的 `attachBlankFormatRelease(quill)` 在 `keydown` 捕获阶段判断「选区折叠 + 落在 `span[data-tag="blank"]` 末尾」，命中 `→` / `↓` 时调 `quill.format('blank', false)`。空格刻意不绑定，否则 `look after` 这类词组答案会被拆到空位外面。组件用 `autoReleaseBlank`（默认 `true`）开关，卸载时靠返回的 detach 解除监听。
- `src/style.css` 内联了 `quill@2` 的 snow 主题（`dist/style.css` 不进 `@import` 解析），升级 quill 时要同步文件头部那一段。

## Docs

- Rslib: https://rslib.rs/llms.txt
- Rsbuild: https://rsbuild.rs/llms.txt
- Rspress: https://rspress.rs/llms.txt
- Rstest: https://rstest.rs/llms.txt
- Tailwind CSS: https://tailwindcss.com/docs
- Rspress + Tailwind CSS: https://rspress.rs/ui/tailwindcss
