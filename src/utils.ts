// 浏览器会把 style.color 归一成 rgb()；Quill 只在 Delta 层转换（formats/color.js），
// HTML 层不管，所以这里补一次 hex 还原。
export const toHexColor = (html: string) =>
  html.replace(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/g, (_, r, g, b) =>
    `#${[r, g, b].map((v) => (+v).toString(16).padStart(2, '0')).join('')}`,
  );