<script setup lang="ts">
import { DevSettings } from '@debug-mate/client-ui'
import { onMounted, onUnmounted, ref } from 'vue'
import { onQuintupleClick } from './secret-tap'

// 页面自身的响应式状态，随调试面板实时联动
const interval = ref(60 * 15)
const theme = ref('#0ea5e9')
const enabled = ref(true)

// 标题元素引用：连续点击 5 次触发挂载
const titleEl = ref<HTMLElement | null>(null)
// enableWhen 返回的清理函数（卸载时解绑所有触发器）
let disableDebug: (() => void) | null = null

onMounted(() => {
  // 1. 声明调试变量（兼容既有 need 模式）
  DevSettings.need('block-task-interval', {
    label: '锁屏时间(秒)',
    component: 'text',
    initialValue: 60 * 15,
    onChange: v => (interval.value = Number(v)),
  })

  DevSettings.need('feature-enabled', {
    label: '开启新功能',
    component: 'switch',
    initialValue: true,
    onChange: v => (enabled.value = v),
  })

  DevSettings.need('log-level', {
    label: '日志级别',
    component: 'select',
    initialValue: 'info',
    options: [
      { label: 'Debug', value: 'debug' },
      { label: 'Info', value: 'info' },
      { label: 'Warn', value: 'warn' },
      { label: 'Error', value: 'error' },
    ],
    group: '日志',
  })

  DevSettings.need('opacity', {
    label: '遮罩透明度',
    component: 'slider',
    initialValue: 60,
    min: 0,
    max: 100,
    group: '外观',
  })

  DevSettings.need('accent', {
    label: '主题色',
    component: 'color',
    initialValue: '#0ea5e9',
    onChange: v => (theme.value = v),
    group: '外观',
  })

  DevSettings.need('clear-cache', {
    label: '清空缓存',
    component: 'button',
    onClick: () => {
      localStorage.clear()
      // eslint-disable-next-line no-alert
      alert('缓存已清空')
    },
    group: '动作',
  })

  // 2. 全局请求头注入（内置公开函数，不出现在面板里）
  DevSettings.interceptRequest(() => ({
    'X-Debug-Mate': '1',
    'X-Log-Level': String(DevSettings.get('log-level')),
  }))

  // 3. 默认隐藏、不挂载。测试人员按需开启：
  //    · 控制台输入 __enableDebugMate() 立即挂载
  //    · 或访问 ?debug=1 / 本地存 __debug_mate_on 自动挂载
  //    · 或连续点击页面标题 5 次自动挂载
  //    挂载后，面板固定由右下角图标点击打开（不绑定快捷键）
  disableDebug = DevSettings.enableWhen({
    iconPosition: 'bottom-right',
    urlParam: 'debug',
    storageKey: '__debug_mate_on',
    trigger: (doMount) => {
      if (!titleEl.value)
        return
      return onQuintupleClick(titleEl.value, doMount)
    },
  })
})

onUnmounted(() => {
  disableDebug?.()
  DevSettings.unmount()
})
</script>

<template>
  <div class="playground" :style="{ '--accent': theme }">
    <header class="playground__header">
      <h1 ref="titleEl">Debug Mate · Playground</h1>
      <p>
        工具默认隐藏。控制台执行
        <kbd>__enableDebugMate()</kbd>
        或访问
        <kbd>?debug=1</kbd>
        挂载图标，点击右下角图标打开面板，修改后实时联动下方状态
      </p>
    </header>

    <div class="state">
      <div class="state__item">
        <span class="state__label">锁屏时间</span>
        <span class="state__value">{{ interval }} 秒</span>
      </div>
      <div class="state__item">
        <span class="state__label">新功能</span>
        <span class="state__value">{{ enabled ? '开启' : '关闭' }}</span>
      </div>
      <div class="state__item">
        <span class="state__label">主题色</span>
        <span class="state__value">
          <i class="swatch" :style="{ background: theme }" />{{ theme }}
        </span>
      </div>
    </div>
  </div>
</template>

<style>
/* 页面不可滚动 */
html,
body,
#app {
  height: 100%;
  margin: 0;
  overflow: hidden;
}
</style>

<style scoped>
.playground {
  --accent: #0ea5e9;
  height: 100vh;
  overflow: hidden;
  padding: 3rem 2rem;
  box-sizing: border-box;
  font-family: system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at 20% 0%, #1a1d26, #0b0c0f 60%);
  color: #e7e7ea;
}

.playground__header {
  margin-bottom: 2.5rem;
}

.playground__header h1 {
  margin: 0 0 0.6rem;
  font-size: 1.6rem;
  font-weight: 700;
  letter-spacing: 0.3px;
}

.playground__header p {
  margin: 0;
  opacity: 0.7;
  font-size: 0.92rem;
}

kbd {
  padding: 1px 7px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 0.8em;
}

.state {
  display: grid;
  gap: 12px;
  max-width: 420px;
}

.state__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.state__label {
  opacity: 0.6;
  font-size: 0.9rem;
}

.state__value {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}

.swatch {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
</style>
