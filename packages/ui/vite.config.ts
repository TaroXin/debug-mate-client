import { defineConfig } from 'vite'

export default defineConfig({
  // 用 lightningcss 压缩 .css?inline 导入的样式（能正确处理 url()、cubic-bezier()
  // 等括号内内容），配合 styles.ts 从 .css 文件导入。
  css: { transformer: 'lightningcss' },
  build: {
    cssMinify: 'lightningcss',
    lib: {
      entry: 'src/index.ts',
      name: 'DevSettings',
      fileName: format =>
        format === 'es' ? 'debug-mate-ui.js' : 'debug-mate-ui.umd.cjs',
      formats: ['es', 'umd'],
    },
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    // es2022 原生支持 class 字段声明，避免 esbuild 降级注入 __publicField/__defProp
    // 等辅助函数（本库大量使用实例字段），直接省下产物里成片的样板代码。
    target: 'es2022',
    // ES 产物保留可读、交由下游打包器压缩与 tree-shake（库惯例）；
    // UMD 面向 <script>/CDN 直接引用，是终端形态，由 vite 内置 terser 压缩。
    minify: 'terser',
    terserOptions: {
      compress: {
        passes: 3,
        drop_console: true,
        drop_debugger: true,
        toplevel: true,
        pure_getters: true,
        unsafe: true,
        unsafe_arrows: true,
        unsafe_methods: true,
        booleans_as_integers: true,
      },
      mangle: { toplevel: true },
      format: { comments: false },
    },
  },
  server: {
    port: 5173,
  },
})
