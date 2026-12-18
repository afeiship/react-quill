// Quill 插件注册表：每个插件目录在 import 时自行注册 blot / icon / module。
// 新增插件：建 src/plugins/<name>/，然后在这里 import 一次，需要实例级行为的再具名导出。
// 样式不在这里 import，统一由 src/style.css 产出 dist/style.css。
import './blank-blot';
import './counter';

export { attachBlankFormatRelease } from './blank-blot';
export { formatToolbarLabels, DEFAULT_TOOLBAR_LABELS } from './toolbar-labels';
export type { ToolbarLabelsConfig } from './toolbar-labels';
