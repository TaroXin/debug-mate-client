import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    // 从总工作台启动时（NO_OPEN=1）不自动打开浏览器，避免弹出多余标签；
    // 单独 dev 时仍自动打开
    open: !process.env.NO_OPEN,
  },
  resolve: {
    // 开发直接指向 UI 源码，vite 自行编译 TS——无需预构建、无启动竞态、改 UI 即热更新
    alias: {
      '@debug-mate/client-ui': path.resolve(__dirname, '../../packages/ui/src/index.ts'),
    },
  },
})
