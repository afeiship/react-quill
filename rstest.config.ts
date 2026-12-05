import { withRslibConfig } from '@rstest/adapter-rslib';
import { defineConfig } from '@rstest/core';

export default defineConfig({
  extends: withRslibConfig(),
  setupFiles: ['./__tests__/rstest.setup.ts'],
  test: {
    // Quill 依赖真实 DOM（contenteditable / toolbar），happy-dom 够用且比 jsdom 快
    environment: 'happy-dom',
    include: ['__tests__/**/*.{test,spec}.{ts,tsx}'],
  },
});