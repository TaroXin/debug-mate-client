# Debug Mate

简约调试控制面板 —— **零框架、纯原生 TS**，被业务项目引用时体积最小（**~7.4 kB gzip**）。

在页面里用一句 `DevSettings.need(...)` 声明一个调试变量，它就会出现在悬浮控制面板里，可实时修改并联动页面。

## 一键启动调试

```bash
pnpm install          # 首次

pnpm dev:vue          # Vue 示例   → http://localhost:5174 （自动打开）
pnpm dev:react        # React 示例 → http://localhost:5175 （自动打开）
```

> 开发时 playground 直接引用 UI 源码（`packages/ui/src`），改动 UI 立即热更新，**无需预构建**。

其他命令：

```bash
pnpm test             # 全量单测（41 项，覆盖 store / 请求拦截 / 面板 / 按需挂载 / React & Vue 生命周期）
pnpm build            # 构建 UI 库 + 类型声明 + 两个 playground
pnpm lint             # 代码检查
```

## 核心 API

```ts
import { DevSettings } from '@debug-mate/ui'

// 1. 声明变量（兼容既有 need 模式），返回响应式句柄
const interval = DevSettings.need('block-task-interval', {
  label: '锁屏时间(秒)',
  component: 'text', // text | number | switch | select | slider | color | button
  initialValue: 60 * 15,
  onChange: v => console.log('变了', v),
})
interval.value // 读取
interval.set(120) // 写入
interval.subscribe(v => console.log(v)) // 订阅

// 2. 全局请求头注入（内置公开函数，不出现在面板 UI 里）
DevSettings.interceptRequest(() => ({
  Authorization: `Bearer ${getToken()}`,
}))

// 3. 工具默认隐藏、不挂载。声明「何时挂载」——满足任一条件才挂载出图标：
//    · 控制台执行 __enableDebugMate() 立即挂载
//    · URL 带 ?debug=1，或本地存了 __debug_mate_on 时自动挂载
DevSettings.enableWhen({
  iconPosition: 'bottom-right',
  urlParam: 'debug',
  storageKey: '__debug_mate_on',
})
// 也可完全跳过 enableWhen，业务方自行决定时机直接挂载：
// DevSettings.mount({ iconPosition: 'bottom-right' })

// 面板固定由图标点击打开；open()/close()/toggle() 供程序化控制
```

完整用法见 `playgrounds/vue/src/app.vue` 与 `playgrounds/react/src/app.tsx`（六种控件 + 请求注入 + 按需挂载 + 状态实时联动）。启动后在控制台执行 `__enableDebugMate()` 或访问 `?debug=1` 即可看到图标。

## 控件类型

| component | 说明 | 相关配置 |
|---|---|---|
| `text` | 文本（默认） | |
| `number` | 数字 | `min` `max` `step` |
| `switch` | 开关 | |
| `select` | 下拉 | `options: [{ label, value }]` |
| `slider` | 滑块 | `min` `max` `step` |
| `color` | 颜色 | |
| `button` | 动作按钮（非变量） | `onClick` |

其他通用配置：`group`（分组）、`order`（排序）、`persist`（是否持久化，默认 true）。

## 设计要点

- **体积最小**：无运行时框架，`sideEffects:false` 可摇树，ES 7.4 kB / UMD 5.6 kB gzip
- **样式隔离**：面板挂在 Shadow DOM 内，不污染宿主页面
- **持久化**：变量值默认写入 `localStorage`（前缀 `__debug_mate__`），刷新保留；单个变量可 `persist:false` 关闭
- **框架无关**：React `useEffect`、Vue `onMounted/onUnmounted` 皆有单测覆盖，且共享同一份状态

## 目录结构

```
packages/ui              # @debug-mate/ui —— 核心库（纯原生 TS）
playgrounds/vue          # Vue 示例
playgrounds/react        # React 示例
```
