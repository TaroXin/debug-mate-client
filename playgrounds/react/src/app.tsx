import { DevSettings } from '@debug-mate/client-ui'
import { useEffect, useRef, useState } from 'react'
import { onQuintupleClick } from './secret-tap'
import './app.css'

export function App() {
  // 页面自身的响应式状态，随调试面板实时联动
  const [interval, setInterval] = useState(60 * 15)
  const [enabled, setEnabled] = useState(true)
  const [theme, setTheme] = useState('#0ea5e9')
  // 标题元素引用：连续点击 5 次触发挂载
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    // 1. 声明调试变量（兼容既有 need 模式）
    DevSettings.need('block-task-interval', {
      label: '锁屏时间(秒)',
      component: 'text',
      initialValue: 60 * 15,
      onChange: v => setInterval(Number(v)),
    })

    DevSettings.need('feature-enabled', {
      label: '开启新功能',
      component: 'switch',
      initialValue: true,
      onChange: v => setEnabled(v),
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
      onChange: v => setTheme(v),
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
    const stopIntercept = DevSettings.interceptRequest(() => ({
      'X-Debug-Mate': '1',
      'X-Log-Level': String(DevSettings.get('log-level')),
    }))

    // 3. 默认隐藏、不挂载。测试人员按需开启：
    //    · 控制台输入 __enableDebugMate() 立即挂载
    //    · 或访问 ?debug=1 / 本地存 __debug_mate_on 自动挂载
    //    · 或连续点击页面标题 5 次自动挂载
    //    挂载后，面板固定由右下角图标点击打开（不绑定快捷键）
    const disable = DevSettings.enableWhen({
      iconPosition: 'bottom-right',
      urlParam: 'debug',
      storageKey: '__debug_mate_on',
      trigger: (doMount) => {
        if (!titleRef.current)
          return
        return onQuintupleClick(titleRef.current, doMount)
      },
    })

    return () => {
      disable()
      stopIntercept()
      DevSettings.unmount()
    }
  }, [])

  return (
    <div className="playground" style={{ '--accent': theme } as React.CSSProperties}>
      <header className="playground__header">
        <h1 ref={titleRef}>Debug Mate · React Playground</h1>
        <p>
          工具默认隐藏。控制台执行
          {' '}
          <kbd>__enableDebugMate()</kbd>
          {' '}
          或访问
          {' '}
          <kbd>?debug=1</kbd>
          {' '}
          挂载图标，点击右下角图标打开面板，修改后实时联动下方状态
        </p>
      </header>

      <div className="state">
        <div className="state__item">
          <span className="state__label">锁屏时间</span>
          <span className="state__value">
            {interval}
            {' '}
            秒
          </span>
        </div>
        <div className="state__item">
          <span className="state__label">新功能</span>
          <span className="state__value">{enabled ? '开启' : '关闭'}</span>
        </div>
        <div className="state__item">
          <span className="state__label">主题色</span>
          <span className="state__value">
            <i className="swatch" style={{ background: theme }} />
            {theme}
          </span>
        </div>
      </div>
    </div>
  )
}
