import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';

const pkg = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));

// rslib 内置的 lib 级 banner，js/css/dts 三处各注入一次，不需要额外插件。
const meta = [pkg.name, `v${pkg.version}`, pkg.license, pkg.homepage || pkg.repository?.url]
  .filter(Boolean)
  .join(' | ');
const BANNER = `/*! ${meta} */`;

export default defineConfig({
  // bundle: false 表示只做语法降级与转译，保留模块结构，产物更贴近源码、便于 tree-shaking
  bundle: false,
  dts: true,
  // 组件里 ReactQuill.version 取构建期注入的版本号，避免运行时读 package.json
  source: {
    define: {
      __VERSION__: JSON.stringify(pkg.version),
    },
  },
  banner: { js: BANNER, css: BANNER, dts: BANNER },
  output: {
    target: 'web',
    minify: { js: false, css: true },
    // 注意：这里刻意不写 output.copy。
    // bundle:false 下 rslib 会把 src/ 里的 CSS 收进构建图并产出 dist/style.css，
    // 再叠一个 copy: [{ from: 'src/style.css', to: 'style.css' }] 就是两个写者对同一个
    // 文件并发写，产物会被写成「原文 + 一段错位的重复片段」（1.0.6 的 style.css 就这么坏的，
    // postcss 会直接报 Unknown word）。让 CSS 管线单独产出即可，文件级内容由 copy 提供的
    // 字节级保真并不需要 —— 我们要的只是 dist/style.css 存在且合法。
  },
  plugins: [pluginReact()],
});