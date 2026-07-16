import antfu from '@antfu/eslint-config'

// 根目录统一配置：Vue / TypeScript 按文件类型生效
export default antfu({
  vue: true,
  typescript: true,
  ignores: ['**/dist/**', '**/types/**'],
})
