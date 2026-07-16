/**
 * 框架集成单测：验证 DevSettings 在 React 与 Vue 的组件生命周期中
 * 正确 mount / need / 响应事件 / unmount，且跨框架共享同一份变量状态。
 *
 * 这里用轻量的「生命周期模拟」替代真实框架运行时——React 的 effect
 * 与 Vue 的 onMounted/onUnmounted 本质都是「挂载时调用 A、卸载时调用 B」，
 * 我们直接驱动这套契约，避免为库引入 react/vue 重依赖。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DevSettings } from '../src/index'

function shadow(): ShadowRoot | null {
  const host = document.querySelector('[data-debug-mate]') as HTMLElement | null
  return host?.shadowRoot ?? null
}

/** 模拟 React 组件：useEffect(() => { mount; return unmount }, []) */
function reactComponent(effect: () => () => void) {
  let cleanup: (() => void) | null = null
  return {
    render: () => {
      cleanup = effect()
    },
    unmount: () => {
      cleanup?.()
      cleanup = null
    },
  }
}

/** 模拟 Vue 组件：onMounted(mount) / onUnmounted(unmount) */
function vueComponent(hooks: { mounted: () => void, unmounted: () => void }) {
  return {
    mount: () => hooks.mounted(),
    unmount: () => hooks.unmounted(),
  }
}

describe('框架集成', () => {
  beforeEach(() => {
    localStorage.clear()
    DevSettings.reset()
    document.body.innerHTML = ''
  })

  describe('react', () => {
    it('useEffect 挂载/卸载生命周期驱动面板', () => {
      const comp = reactComponent(() => {
        DevSettings.mount({ persist: false })
        return () => DevSettings.unmount()
      })
      comp.render()
      expect(document.querySelector('[data-debug-mate]')).not.toBeNull()
      comp.unmount()
      expect(document.querySelector('[data-debug-mate]')).toBeNull()
    })

    it('onChange 事件回调在值变化时触发（模拟 setState）', () => {
      const setState = vi.fn()
      reactComponent(() => {
        DevSettings.mount({ persist: false })
        const h = DevSettings.need('react-var', {
          component: 'number',
          initialValue: 1,
        })
        const off = h.subscribe(setState)
        return () => {
          off()
          DevSettings.unmount()
        }
      }).render()

      DevSettings.set('react-var', 2)
      expect(setState).toHaveBeenCalledWith(2)
    })
  })

  describe('vue', () => {
    it('onMounted/onUnmounted 生命周期驱动面板', () => {
      const comp = vueComponent({
        mounted: () => DevSettings.mount({ persist: false, iconPosition: 'bottom-right' }),
        unmounted: () => DevSettings.unmount(),
      })
      comp.mount()
      expect(shadow()?.querySelector('.dm-fab')).not.toBeNull()
      comp.unmount()
      expect(document.querySelector('[data-debug-mate]')).toBeNull()
    })

    it('面板控件事件实时同步到 ref（模拟响应式）', () => {
      const ref = { value: 15 }
      vueComponent({
        mounted: () => {
          DevSettings.mount({ persist: false })
          DevSettings.need('vue-interval', {
            component: 'text',
            initialValue: 15,
            onChange: v => (ref.value = v),
          })
          DevSettings.open()
        },
        unmounted: () => DevSettings.unmount(),
      }).mount()

      const input = shadow()!.querySelector('.dm-input') as HTMLInputElement
      input.value = '99'
      input.dispatchEvent(new Event('input'))
      expect(ref.value).toBe('99')
    })

    it('刷新后 need() 用持久化值回放 onChange，业务状态回显', () => {
      // 第一次：声明并改值，持久化到 localStorage
      DevSettings.need('vue-accent', { initialValue: '#0ea5e9' })
      DevSettings.set('vue-accent', '#ff0000')

      // 模拟刷新：清空内存态（localStorage 保留），业务 ref 回到 initialValue
      DevSettings.reset()
      const ref = { value: '#0ea5e9' }

      // 重新声明：应立即用持久化值 #ff0000 回放 onChange
      DevSettings.need('vue-accent', {
        initialValue: '#0ea5e9',
        onChange: v => (ref.value = v),
      })
      expect(ref.value).toBe('#ff0000')
    })

    it('无持久化时 need() 不回放 onChange（避免无谓触发）', () => {
      const onChange = vi.fn()
      DevSettings.need('vue-fresh', { initialValue: 7, onChange })
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  it('跨框架共享同一份状态：React 写入，Vue 读取', () => {
    // React 侧挂载并声明
    reactComponent(() => {
      DevSettings.mount({ persist: false })
      DevSettings.need('shared', { initialValue: 'from-react' })
      return () => {}
    }).render()

    // Vue 侧读取并修改（同一单例）
    vueComponent({
      mounted: () => {
        expect(DevSettings.get('shared')).toBe('from-react')
        DevSettings.set('shared', 'from-vue')
      },
      unmounted: () => {},
    }).mount()

    expect(DevSettings.get('shared')).toBe('from-vue')
  })
})
