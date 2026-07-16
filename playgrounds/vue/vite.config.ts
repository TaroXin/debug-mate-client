import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5174,
    open: true,
  },
  resolve: {
    // 开发直接指向 UI 源码，vite 自行编译 TS——无需预构建、无启动竞态、改 UI 即热更新
    alias: {
      '@debug-mate/ui': path.resolve(__dirname, '../../packages/ui/src/index.ts'),
    },
  },
})
