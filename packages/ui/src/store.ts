import type { FieldConfig } from './types'

export interface FieldEntry {
  key: string
  config: Required<Pick<FieldConfig, 'label' | 'component'>> & FieldConfig
  value: any
  /** 每个字段的订阅者 */
  listeners: Set<(value: any) => void>
  /** 声明顺序，用于稳定排序 */
  seq: number
}

type GlobalListener = () => void

/** localStorage 键名默认前缀 */
const DEFAULT_STORAGE_PREFIX = '__debug_mate__'

/**
 * 变量存储：负责保存所有 need() 声明的字段、值、订阅关系与持久化。
 * 与 UI 完全解耦，便于单测。
 */
export class Store {
  private fields = new Map<string, FieldEntry>()
  private globalListeners = new Set<GlobalListener>()
  private seq = 0

  persist = true
  storagePrefix = DEFAULT_STORAGE_PREFIX

  private storageKey(key: string): string {
    return `${this.storagePrefix}${key}`
  }

  private readPersisted(key: string): { hit: boolean, value: any } {
    if (typeof localStorage === 'undefined')
      return { hit: false, value: undefined }
    try {
      const raw = localStorage.getItem(this.storageKey(key))
      if (raw === null)
        return { hit: false, value: undefined }
      return { hit: true, value: JSON.parse(raw) }
    }
    catch {
      return { hit: false, value: undefined }
    }
  }

  private writePersisted(entry: FieldEntry): void {
    if (typeof localStorage === 'undefined')
      return
    const shouldPersist = entry.config.persist ?? this.persist
    if (!shouldPersist)
      return
    try {
      localStorage.setItem(this.storageKey(entry.key), JSON.stringify(entry.value))
    }
    catch {
      // 忽略配额/隐私模式错误
    }
  }

  /** 声明或复用一个字段。重复声明同 key 会合并配置但保留已有值。 */
  define(key: string, config: FieldConfig): FieldEntry {
    const existing = this.fields.get(key)
    const merged = {
      ...config,
      label: config.label ?? existing?.config.label ?? key,
      component: config.component ?? existing?.config.component ?? 'text',
    } as FieldEntry['config']

    if (existing) {
      existing.config = merged
      this.notifyGlobal()
      return existing
    }

    // 初始值：已持久化 > initialValue > undefined
    const persisted = this.readPersisted(key)
    const value = persisted.hit ? persisted.value : config.initialValue

    const entry: FieldEntry = {
      key,
      config: merged,
      value,
      listeners: new Set(),
      seq: this.seq++,
    }
    this.fields.set(key, entry)
    this.notifyGlobal()
    return entry
  }

  has(key: string): boolean {
    return this.fields.has(key)
  }

  get(key: string): any {
    return this.fields.get(key)?.value
  }

  /** 写入值，触发字段订阅、onChange 与全局监听。value 相同则跳过。 */
  set(key: string, value: any): void {
    const entry = this.fields.get(key)
    if (!entry)
      return
    if (Object.is(entry.value, value))
      return
    entry.value = value
    this.writePersisted(entry)
    entry.listeners.forEach(l => l(value))
    entry.config.onChange?.(value)
    // 注意：值变化不触发 notifyGlobal——面板结构不变，仅由字段级订阅更新对应控件，
    // 避免整块面板重建导致的闪烁 / 输入框失焦。
  }

  subscribe(key: string, cb: (value: any) => void): () => void {
    const entry = this.fields.get(key)
    if (!entry)
      return () => {}
    entry.listeners.add(cb)
    return () => entry.listeners.delete(cb)
  }

  /** 监听「字段集合结构」变化（define 时新增/合并），用于面板重建。值变化不在此列。 */
  subscribeGlobal(cb: GlobalListener): () => void {
    this.globalListeners.add(cb)
    return () => this.globalListeners.delete(cb)
  }

  private notifyGlobal(): void {
    this.globalListeners.forEach(l => l())
  }

  /** 按 group + order + seq 稳定排序，返回所有字段。 */
  list(): FieldEntry[] {
    return [...this.fields.values()].sort((a, b) => {
      const oa = a.config.order ?? 0
      const ob = b.config.order ?? 0
      if (oa !== ob)
        return oa - ob
      return a.seq - b.seq
    })
  }

  /** 清空存储并恢复默认配置（主要用于测试 / 热重载隔离）。 */
  reset(): void {
    this.fields.clear()
    this.globalListeners.clear()
    this.seq = 0
    // 一并恢复配置默认值，避免上一次 mount({ persist: false }) 等设置泄漏到下一轮
    this.persist = true
    this.storagePrefix = DEFAULT_STORAGE_PREFIX
  }
}
