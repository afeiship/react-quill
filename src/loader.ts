// Quill 在模块初始化时就会碰 document，不能出现在组件顶层 import 里，
// 否则 ssr / 文档站 SSG 会直接报 `document is not defined`。
type QuillCtor = typeof import('quill')['default'];

let loaded: Promise<{ Quill: QuillCtor; plugins: typeof import('./plugins') }> | null = null;

export const loadQuill = async () => {
  if (!loaded) {
    // 插件必须先注册完再 new Quill
    loaded = (async () => {
      const plugins = await import('./plugins');
      const { default: Quill } = await import('quill');
      return { Quill, plugins };
    })();
  }
  return loaded;
};