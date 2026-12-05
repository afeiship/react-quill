// Quill 在模块初始化时就会碰 document，不能出现在组件顶层 import 里，
// 否则 ssr / 文档站 SSG 会直接报 `document is not defined`。
let quillPromise: Promise<typeof import('quill')['default']> | null = null;

export const loadQuill = async () => {
  if (!quillPromise) {
    // 插件必须先注册完再 new Quill
    quillPromise = (async () => {
      await import('./plugins');
      const mod = await import('quill');
      return mod.default;
    })();
  }
  return quillPromise;
};