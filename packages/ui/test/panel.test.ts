import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DevSettings } from '../src/index'

function shadow(): ShadowRoot {
  const host = document.querySelector('[data-debug-mate]') as HTMLElement
  return host.shadowRoot!
}

describe('devSettings 面板', () => {
  beforeEach(() => {
    localStorage.clear()
    DevSettings.reset()
    document.body.innerHTML = ''
  })

  it('mount 后在 body 注入 shadow host 与悬浮图标', () => {
    DevSettings.mount({ persist: false })
    const host = document.querySelector('[data-debug-mate]')
    expect(host).not.toBeNull()
    expect(shadow().querySelector('.dm-fab')).not.toBeNull()
  })

  it('showIcon:false 时不渲染图标', () => {
    DevSettings.mount({ persist: false, showIcon: false })
    expect(shadow().querySelector('.dm-fab')).toBeNull()
  })

  it('open/close/toggle 控制面板显隐', () => {
    DevSettings.mount({ persist: false })
    expect(shadow().querySelector('.dm-panel')).toBeNull()
    DevSettings.open()
    expect(shadow().querySelector('.dm-panel')).not.toBeNull()
    expect(DevSettings.isOpen()).toBe(true)
    DevSettings.close()
    expect(shadow().querySelector('.dm-panel')).toBeNull()
    DevSettings.toggle()
    expect(shadow().querySelector('.dm-panel')).not.toBeNull()
  })

  it('need 声明的变量渲染为对应控件并可实时修改', () => {
    DevSettings.mount({ persist: false })
    DevSettings.need('panel-interval', {
      label: '间隔',
      component: 'number',
      initialValue: 15,
    })
    DevSettings.open()
    const input = shadow().querySelector(
      '.dm-input[type="number"]',
    ) as HTMLInputElement
    expect(input.value).toBe('15')
    input.value = '30'
    input.dispatchEvent(new Event('input'))
    expect(DevSettings.get('panel-interval')).toBe(30)
  })

  it('switch 控件双向绑定', () => {
    DevSettings.mount({ persist: false })
    DevSettings.need('flag', { component: 'switch', initialValue: false })
    DevSettings.open()
    const cb = shadow().querySelector(
      '.dm-switch input',
    ) as HTMLInputElement
    expect(cb.checked).toBe(false)
    cb.checked = true
    cb.dispatchEvent(new Event('change'))
    expect(DevSettings.get('flag')).toBe(true)
  })

  it('button 控件触发 onClick', () => {
    DevSettings.mount({ persist: false })
    const onClick = vi.fn()
    DevSettings.need('act', { label: '清缓存', component: 'button', onClick })
    DevSettings.open()
    const btn = shadow().querySelector('.dm-btn') as HTMLButtonElement
    btn.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('挂载后新增 need 会实时刷新已打开的面板', () => {
    DevSettings.mount({ persist: false })
    DevSettings.open()
    const before = shadow().querySelectorAll('.dm-row').length
    DevSettings.need('late', { label: '迟到', component: 'text' })
    const after = shadow().querySelectorAll('.dm-row').length
    expect(after).toBe(before + 1)
  })

  it('iconPosition 应用到图标定位容器', () => {
    DevSettings.mount({ persist: false, iconPosition: 'top-right' })
    const pos = shadow().querySelector('.dm-fab-pos') as HTMLElement
    expect(pos.style.cssText).toContain('right')
    expect(pos.style.cssText).toContain('top')
    // 图标按钮本身仍存在
    expect(shadow().querySelector('.dm-fab-pos .dm-fab')).not.toBeNull()
  })

  it('修改值不会重建面板（防闪烁）：输入框实例保持不变', () => {
    DevSettings.mount({ persist: false })
    DevSettings.need('nf', { component: 'text', initialValue: 'a' })
    DevSettings.open()
    const input1 = shadow().querySelector('.dm-input') as HTMLInputElement
    input1.value = 'ab'
    input1.dispatchEvent(new Event('input'))
    const input2 = shadow().querySelector('.dm-input') as HTMLInputElement
    // 同一个 DOM 节点，未被重建
    expect(input2).toBe(input1)
    expect(DevSettings.get('nf')).toBe('ab')
  })

  it('外部 DevSettings.set 会同步到面板控件显示', () => {
    DevSettings.mount({ persist: false })
    DevSettings.need('sv', { component: 'text', initialValue: 'x' })
    DevSettings.open()
    const input = shadow().querySelector('.dm-input') as HTMLInputElement
    expect(input.value).toBe('x')
    DevSettings.set('sv', 'y')
    expect(input.value).toBe('y')
  })
})
