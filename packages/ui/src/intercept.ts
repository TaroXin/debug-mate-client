/**
 * 全局请求拦截：统一为页面所有 fetch / XMLHttpRequest 注入请求头。
 *
 * headers 既可以是静态对象，也可以是一个函数（每次请求求值，便于注入动态 token）。
 * 返回一个卸载函数，调用后恢复原生实现。
 *
 * 这是一个「内置公开」函数——它不出现在调试面板里，但作为公开 API 导出，
 * 供外部在自定义请求逻辑时引用做请求注入。
 */

export type HeaderProvider
  = | Record<string, string>
    | (() => Record<string, string>)

function resolveHeaders(provider: HeaderProvider): Record<string, string> {
  return typeof provider === 'function' ? provider() : provider
}

interface Installed {
  fetch: typeof globalThis.fetch
  open: typeof XMLHttpRequest.prototype.open
  send: typeof XMLHttpRequest.prototype.send
}

let installed: Installed | null = null
const providers = new Set<HeaderProvider>()

/** 汇总当前所有已注册 provider 的请求头。 */
function collectHeaders(): Record<string, string> {
  const out: Record<string, string> = {}
  providers.forEach((p) => {
    Object.assign(out, resolveHeaders(p))
  })
  return out
}

function patch(): void {
  if (installed || typeof globalThis === 'undefined')
    return

  const originalFetch = globalThis.fetch
  const originalOpen = XMLHttpRequest.prototype.open
  const originalSend = XMLHttpRequest.prototype.send

  installed = { fetch: originalFetch, open: originalOpen, send: originalSend }

  if (typeof originalFetch === 'function') {
    globalThis.fetch = function patchedFetch(
      this: unknown,
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> {
      const extra = collectHeaders()
      const headers = new Headers(
        init?.headers ?? (input instanceof Request ? input.headers : undefined),
      )
      for (const [k, v] of Object.entries(extra)) headers.set(k, v)
      return originalFetch.call(this, input, { ...init, headers })
    } as typeof globalThis.fetch
  }

  // XHR：在 open 时记录、send 前写入头
  XMLHttpRequest.prototype.open = function patchedOpen(
    this: XMLHttpRequest,
    ...args: any[]
  ) {
    ;(this as any).__dmIntercept = true
    return originalOpen.apply(this, args as any)
  } as any

  XMLHttpRequest.prototype.send = function patchedSend(
    this: XMLHttpRequest,
    ...args: any[]
  ) {
    if ((this as any).__dmIntercept) {
      const extra = collectHeaders()
      for (const [k, v] of Object.entries(extra)) {
        try {
          this.setRequestHeader(k, v)
        }
        catch {
          // 头名非法等场景忽略
        }
      }
    }
    return originalSend.apply(this, args as any)
  } as any
}

/**
 * 注册一组请求头注入。可多次调用叠加。
 * @returns 取消该组注入的函数
 *
 * @example
 * interceptRequest({ 'X-Debug': '1' })
 * interceptRequest(() => ({ Authorization: `Bearer ${getToken()}` }))
 */
export function interceptRequest(provider: HeaderProvider): () => void {
  patch()
  providers.add(provider)
  return () => {
    providers.delete(provider)
    if (providers.size === 0)
      restore()
  }
}

/** 恢复所有被替换的原生实现。 */
export function restore(): void {
  if (!installed)
    return
  if (typeof globalThis.fetch === 'function')
    globalThis.fetch = installed.fetch
  XMLHttpRequest.prototype.open = installed.open
  XMLHttpRequest.prototype.send = installed.send
  installed = null
}

/** 测试辅助：清空所有 provider 并恢复原生。 */
export function __resetIntercept(): void {
  providers.clear()
  restore()
}
