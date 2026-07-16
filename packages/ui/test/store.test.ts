import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Store } from '../src/store'

describe('store', () => {
  let store: Store

  beforeEach(() => {
    localStorage.clear()
    store = new Store()
    store.persist = false
  })

  it('define 使用 initialValue 作为初始值', () => {
    store.define('a', { initialValue: 42 })
    expect(store.get('a')).toBe(42)
    expect(store.has('a')).toBe(true)
  })

  it('label 缺省时回退到 key，component 缺省为 text', () => {
    const entry = store.define('foo', {})
    expect(entry.config.label).toBe('foo')
    expect(entry.config.component).toBe('text')
  })

  it('set 触发字段订阅并可取消', () => {
    store.define('n', { initialValue: 1 })
    const cb = vi.fn()
    const off = store.subscribe('n', cb)
    store.set('n', 2)
    expect(cb).toHaveBeenCalledWith(2)
    off()
    store.set('n', 3)
    expect(cb).toHaveBeenCalledTimes(1)
  })

  it('值相同时不触发订阅', () => {
    store.define('n', { initialValue: 1 })
    const cb = vi.fn()
    store.subscribe('n', cb)
    store.set('n', 1)
    expect(cb).not.toHaveBeenCalled()
  })

  it('onChange 配置在 set 时被调用', () => {
    const onChange = vi.fn()
    store.define('x', { initialValue: 0, onChange })
    store.set('x', 5)
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('重复 define 同 key 保留已有值并合并配置', () => {
    store.define('k', { initialValue: 10, label: '旧' })
    store.set('k', 99)
    store.define('k', { label: '新', component: 'number' })
    expect(store.get('k')).toBe(99)
    const entry = store.list().find(e => e.key === 'k')!
    expect(entry.config.label).toBe('新')
    expect(entry.config.component).toBe('number')
  })

  it('subscribeGlobal 在 define/set 时触发', () => {
    const cb = vi.fn()
    store.subscribeGlobal(cb)
    store.define('a', { initialValue: 1 })
    expect(cb).toHaveBeenCalledTimes(1)
    // 值变化只走字段级订阅，不触发结构订阅（避免面板整体重建导致闪烁）
    store.set('a', 2)
    expect(cb).toHaveBeenCalledTimes(1)
  })

  it('set 只触发对应字段订阅，不触发结构订阅', () => {
    store.define('a', { initialValue: 1 })
    const structural = vi.fn()
    const field = vi.fn()
    store.subscribeGlobal(structural)
    store.subscribe('a', field)
    store.set('a', 9)
    expect(field).toHaveBeenCalledWith(9)
    expect(structural).not.toHaveBeenCalled()
  })

  it('list 按 order 再按声明顺序稳定排序', () => {
    store.define('c', { order: 2 })
    store.define('a', { order: 1 })
    store.define('b', { order: 1 })
    expect(store.list().map(e => e.key)).toEqual(['a', 'b', 'c'])
  })

  describe('持久化', () => {
    it('persist 开启时写入并读取 localStorage', () => {
      const s1 = new Store()
      s1.persist = true
      s1.define('p', { initialValue: 'init' })
      s1.set('p', 'changed')
      // 新实例应从 localStorage 恢复
      const s2 = new Store()
      s2.persist = true
      s2.define('p', { initialValue: 'init' })
      expect(s2.get('p')).toBe('changed')
    })

    it('字段级 persist:false 覆盖全局持久化', () => {
      const s1 = new Store()
      s1.persist = true
      s1.define('np', { initialValue: 1, persist: false })
      s1.set('np', 2)
      expect(localStorage.getItem('__debug_mate__np')).toBeNull()
    })

    it('storagePrefix 生效', () => {
      const s = new Store()
      s.persist = true
      s.storagePrefix = 'pref_'
      s.define('k', { initialValue: 1 })
      s.set('k', 7)
      expect(localStorage.getItem('pref_k')).toBe('7')
    })
  })
})
