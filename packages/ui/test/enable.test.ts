import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DevSettings } from '../src/index'

function mounted(): boolean {
  return !!document.querySelector('[data-debug-mate]')
}

describe('enableWhen 按需挂载', () => {
  beforeEach(() => {
    localStorage.clear()
    DevSettings.reset()
    document.body.innerHTML = ''
    delete (window as any).__enableDebugMate
  })

  it('默认不挂载，仅在 window 暴露控制台命令', () => {
    DevSettings.enableWhen({ persist: false })
    expect(mounted()).toBe(false)
    expect(typeof (window as any).__enableDebugMate).toBe('function')
  })

  it('调用控制台命令后挂载', () => {
    DevSettings.enableWhen({ persist: false })
    ;(window as any).__enableDebugMate()
    expect(mounted()).toBe(true)
  })

  it('可自定义控制台命令名', () => {
    DevSettings.enableWhen({ persist: false, console: 'openDbg' })
    expect(typeof (window as any).openDbg).toBe('function')
    ;(window as any).openDbg()
    expect(mounted()).toBe(true)
    delete (window as any).openDbg
  })

  it('console:false 时不暴露命令', () => {
    DevSettings.enableWhen({ persist: false, console: false })
    expect((window as any).__enableDebugMate).toBeUndefined()
  })

  it('storageKey 存在（真值）时自动挂载', () => {
    localStorage.setItem('__dm_on', '1')
    DevSettings.enableWhen({ persist: false, storageKey: '__dm_on' })
    expect(mounted()).toBe(true)
  })

  it('storageKey 值为 0/false 时不挂载', () => {
    localStorage.setItem('__dm_on', '0')
    DevSettings.enableWhen({ persist: false, storageKey: '__dm_on' })
    expect(mounted()).toBe(false)
  })

  it('自定义 trigger 拿到 mount 回调，调用即挂载', () => {
    let fire: () => void = () => {}
    DevSettings.enableWhen({
      persist: false,
      console: false,
      trigger: (mount) => {
        fire = mount
      },
    })
    expect(mounted()).toBe(false)
    fire()
    expect(mounted()).toBe(true)
  })

  it('返回的清理函数会移除控制台命令与自定义触发器', () => {
    const off = vi.fn()
    const disable = DevSettings.enableWhen({
      persist: false,
      trigger: () => off,
    })
    disable()
    expect((window as any).__enableDebugMate).toBeUndefined()
    expect(off).toHaveBeenCalledTimes(1)
  })
})
