import type { Store } from './store'
import type { IconPosition, MountOptions } from './types'
import { CSS, ICON_POSITIONS } from './styles'

// 控制推子图标：两条推子线 + 旋钮，契合「调试控制台」语义
const FAB_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="16" x2="20" y2="16"/><circle cx="9" cy="8" r="2.4" fill="currentColor" stroke="none"/><circle cx="15" cy="16" r="2.4" fill="currentColor" stroke="none"/></svg>`
const CLOSE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`

/**
 * 面板 UI 控制器。纯 DOM，样式隔离在 shadow root 内。
 * 负责挂载图标、按需渲染面板、并把控件与 Store 双向绑定。
 */
export class Panel {
  private host: HTMLElement | null = null
  private root: ShadowRoot | null = null
  private wrap!: HTMLDivElement
  private mask: HTMLDivElement | null = null
  private opened = false
  private unsubscribe: (() => void) | null = null
  /** 面板打开期间，各控件对字段值变化的订阅，close 时统一清理 */
  private fieldUnsubs: Array<() => void> = []
  private opts: Required<Omit<MountOptions, 'target'>> = defaults()

  constructor(private store: Store) {}

  mount(container: HTMLElement, options: MountOptions): void {
    if (this.host)
      return
    // 每次挂载都从默认值起算，避免上一次的选项（如 showIcon）残留
    this.opts = { ...defaults(), ...stripUndefined(options) }

    this.host = document.createElement('div')
    this.host.setAttribute('data-debug-mate', '')
    this.root = this.host.attachShadow({ mode: 'open' })

    const style = document.createElement('style')
    style.textContent = CSS
    this.root.appendChild(style)

    this.wrap = document.createElement('div')
    this.wrap.className = 'dm'
    this.root.appendChild(this.wrap)

    if (this.opts.showIcon)
      this.renderFab(this.opts.iconPosition)

    container.appendChild(this.host)

    // 字段变化时，若面板打开则重渲染
    this.unsubscribe = this.store.subscribeGlobal(() => {
      if (this.opened)
        this.renderPanel()
    })
  }

  unmount(): void {
    this.clearFieldSubs()
    this.unsubscribe?.()
    this.unsubscribe = null
    this.host?.remove()
    this.host = null
    this.root = null
    this.mask = null
    this.opened = false
  }

  isMounted(): boolean {
    return !!this.host
  }

  isOpen(): boolean {
    return this.opened
  }

  open(): void {
    if (!this.host || this.opened)
      return
    this.opened = true
    this.renderPanel()
  }

  close(): void {
    if (!this.opened)
      return
    this.opened = false
    this.clearFieldSubs()
    this.mask?.remove()
    this.mask = null
  }

  private clearFieldSubs(): void {
    this.fieldUnsubs.forEach(off => off())
    this.fieldUnsubs = []
  }

  toggle(): void {
    this.opened ? this.close() : this.open()
  }

  private renderFab(position: IconPosition): void {
    // 外层容器负责定位，内层按钮负责视觉 + 缩放动画，避免 transform 冲突
    const pos = el('div', 'dm-fab-pos')
    pos.style.cssText = ICON_POSITIONS[position]
    const fab = document.createElement('button')
    fab.className = 'dm-fab'
    fab.type = 'button'
    fab.setAttribute('aria-label', '打开调试面板')
    fab.innerHTML = FAB_ICON
    fab.addEventListener('click', () => this.toggle())
    pos.appendChild(fab)
    this.wrap.appendChild(pos)
  }

  private renderPanel(): void {
    if (!this.opened)
      return
    this.clearFieldSubs()
    this.mask?.remove()

    const mask = document.createElement('div')
    mask.className = 'dm-mask'
    mask.addEventListener('click', (e) => {
      if (e.target === mask)
        this.close()
    })

    const panel = document.createElement('div')
    panel.className = 'dm-panel'
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-label', this.opts.title)

    panel.appendChild(this.buildHead())
    panel.appendChild(this.buildBody())

    mask.appendChild(panel)
    this.wrap.appendChild(mask)
    this.mask = mask
  }

  private buildHead(): HTMLElement {
    const head = el('div', 'dm-head')
    head.appendChild(el('span', 'dm-dot'))
    const title = el('span', 'dm-title')
    title.textContent = this.opts.title
    head.appendChild(title)
    const count = el('span', 'dm-count')
    count.textContent = `${this.store.list().length}`
    head.appendChild(count)
    const close = document.createElement('button')
    close.className = 'dm-close'
    close.type = 'button'
    close.setAttribute('aria-label', '关闭')
    close.innerHTML = CLOSE_ICON
    close.addEventListener('click', () => this.close())
    head.appendChild(close)
    return head
  }

  private buildBody(): HTMLElement {
    const body = el('div', 'dm-body')
    const fields = this.store.list()

    if (fields.length === 0) {
      const empty = el('div', 'dm-empty')
      empty.textContent = '还没有调试变量，用 DevSettings.need() 声明一个吧'
      body.appendChild(empty)
      return body
    }

    // 按 group 归类，保留排序
    const groups = new Map<string, typeof fields>()
    for (const f of fields) {
      const g = f.config.group ?? '默认'
      if (!groups.has(g))
        groups.set(g, [])
      groups.get(g)!.push(f)
    }

    const single = groups.size === 1 && groups.has('默认')
    for (const [name, items] of groups) {
      if (!single) {
        const label = el('div', 'dm-group')
        label.textContent = name
        body.appendChild(label)
      }
      for (const f of items) body.appendChild(this.buildRow(f))
    }
    return body
  }

  private buildRow(entry: ReturnType<Store['list']>[number]): HTMLElement {
    const row = el('div', 'dm-row')
    const { component } = entry.config

    // button 特殊：整行是一个动作
    if (component === 'button') {
      const label = el('div', 'dm-label')
      label.textContent = entry.config.label
      row.appendChild(label)
      const ctl = el('div', 'dm-ctl')
      const btn = document.createElement('button')
      btn.className = 'dm-btn'
      btn.type = 'button'
      btn.textContent = '执行'
      btn.addEventListener('click', () => entry.config.onClick?.())
      ctl.appendChild(btn)
      row.appendChild(ctl)
      return row
    }

    const label = el('div', 'dm-label')
    label.textContent = entry.config.label
    const key = el('span', 'dm-key')
    key.textContent = entry.key
    label.appendChild(key)
    row.appendChild(label)

    const ctl = el('div', 'dm-ctl')
    ctl.appendChild(this.buildControl(entry))
    row.appendChild(ctl)
    return row
  }

  private buildControl(entry: ReturnType<Store['list']>[number]): HTMLElement {
    const { key, config } = entry
    // editing 标记：用户正在此控件里输入时，屏蔽自身回写，避免回环 / 光标跳动
    let editing = false
    const commit = (v: any): void => {
      editing = true
      this.store.set(key, v)
      editing = false
    }
    // 注册「外部改值 → 更新控件显示」的订阅（DevSettings.set 等场景）
    const onExternal = (apply: (v: any) => void): void => {
      this.fieldUnsubs.push(
        this.store.subscribe(key, (v) => {
          if (!editing)
            apply(v)
        }),
      )
    }

    switch (config.component) {
      case 'switch': {
        const wrap = el('label', 'dm-switch')
        const input = document.createElement('input')
        input.type = 'checkbox'
        input.checked = !!entry.value
        input.addEventListener('change', () => commit(input.checked))
        onExternal(v => (input.checked = !!v))
        const track = el('span', 'dm-track')
        track.appendChild(el('span', 'dm-thumb'))
        wrap.appendChild(input)
        wrap.appendChild(track)
        return wrap
      }
      case 'select': {
        const sel = document.createElement('select')
        sel.className = 'dm-select';
        (config.options ?? []).forEach((o) => {
          const opt = document.createElement('option')
          opt.value = String(o.value)
          opt.textContent = o.label
          opt.selected = o.value === entry.value
          sel.appendChild(opt)
        })
        sel.addEventListener('change', () => {
          const picked = (config.options ?? []).find(o => String(o.value) === sel.value)
          commit(picked ? picked.value : sel.value)
        })
        onExternal(v => (sel.value = String(v)))
        return sel
      }
      case 'slider': {
        const wrap = el('div', 'dm-slider-wrap')
        const input = document.createElement('input')
        input.type = 'range'
        input.className = 'dm-slider'
        input.min = String(config.min ?? 0)
        input.max = String(config.max ?? 100)
        input.step = String(config.step ?? 1)
        input.value = String(entry.value ?? config.min ?? 0)
        const val = el('span', 'dm-slider-val')
        val.textContent = input.value
        input.addEventListener('input', () => {
          val.textContent = input.value
          commit(Number(input.value))
        })
        onExternal((v) => {
          input.value = String(v)
          val.textContent = input.value
        })
        wrap.appendChild(input)
        wrap.appendChild(val)
        return wrap
      }
      case 'color': {
        const input = document.createElement('input')
        input.type = 'color'
        input.className = 'dm-color'
        input.value = String(entry.value ?? '#000000')
        input.addEventListener('input', () => commit(input.value))
        onExternal(v => (input.value = String(v)))
        return input
      }
      case 'number': {
        const input = document.createElement('input')
        input.type = 'number'
        input.className = 'dm-input'
        if (config.min != null)
          input.min = String(config.min)
        if (config.max != null)
          input.max = String(config.max)
        if (config.step != null)
          input.step = String(config.step)
        input.value = entry.value == null ? '' : String(entry.value)
        input.addEventListener('input', () => {
          commit(input.value === '' ? undefined : Number(input.value))
        })
        onExternal(v => (input.value = v == null ? '' : String(v)))
        return input
      }
      default: {
        const input = document.createElement('input')
        input.type = 'text'
        input.className = 'dm-input'
        input.value = entry.value == null ? '' : String(entry.value)
        input.addEventListener('input', () => commit(input.value))
        onExternal(v => (input.value = v == null ? '' : String(v)))
        return input
      }
    }
  }
}

function defaults(): Required<Omit<MountOptions, 'target'>> {
  return {
    iconPosition: 'bottom-center',
    showIcon: true,
    title: 'Debug Mate',
    persist: true,
    storagePrefix: '__debug_mate__',
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  return node
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  const out: Partial<T> = {}
  for (const k in obj) {
    if (obj[k] !== undefined)
      out[k] = obj[k]
  }
  return out
}
