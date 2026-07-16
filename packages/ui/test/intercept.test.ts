import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { __resetIntercept, interceptRequest } from '../src/intercept'

describe('interceptRequest', () => {
  let originalFetch: typeof globalThis.fetch

  beforeEach(() => {
    originalFetch = vi.fn(async (_input: any, init?: RequestInit) => {
      return new Response(JSON.stringify({ headers: init?.headers }), {
        status: 200,
      })
    }) as any
    globalThis.fetch = originalFetch
  })

  afterEach(() => {
    __resetIntercept()
  })

  it('为 fetch 注入静态请求头', async () => {
    interceptRequest({ 'X-Debug': '1' })
    await fetch('/api')
    const init = (originalFetch as any).mock.calls[0][1] as RequestInit
    const headers = init.headers as Headers
    expect(headers.get('X-Debug')).toBe('1')
  })

  it('支持函数式动态请求头', async () => {
    let token = 'a'
    interceptRequest(() => ({ Authorization: `Bearer ${token}` }))
    await fetch('/api')
    token = 'b'
    await fetch('/api')
    const h1 = (originalFetch as any).mock.calls[0][1].headers as Headers
    const h2 = (originalFetch as any).mock.calls[1][1].headers as Headers
    expect(h1.get('Authorization')).toBe('Bearer a')
    expect(h2.get('Authorization')).toBe('Bearer b')
  })

  it('多个 provider 叠加', async () => {
    interceptRequest({ 'X-A': '1' })
    interceptRequest({ 'X-B': '2' })
    await fetch('/api')
    const h = (originalFetch as any).mock.calls[0][1].headers as Headers
    expect(h.get('X-A')).toBe('1')
    expect(h.get('X-B')).toBe('2')
  })

  it('保留调用方原有请求头', async () => {
    interceptRequest({ 'X-Debug': '1' })
    await fetch('/api', { headers: { 'Content-Type': 'application/json' } })
    const h = (originalFetch as any).mock.calls[0][1].headers as Headers
    expect(h.get('Content-Type')).toBe('application/json')
    expect(h.get('X-Debug')).toBe('1')
  })

  it('取消注入后不再注入，且所有 provider 移除后恢复原生 fetch', async () => {
    const off = interceptRequest({ 'X-Debug': '1' })
    expect(globalThis.fetch).not.toBe(originalFetch)
    off()
    expect(globalThis.fetch).toBe(originalFetch)
  })

  it('为 XMLHttpRequest 注入请求头', () => {
    // 先把原生 send 换成 no-op，intercept 会包裹这个 no-op，避免真实网络
    const nativeSend = XMLHttpRequest.prototype.send
    XMLHttpRequest.prototype.send = function () {}
    try {
      interceptRequest({ 'X-Debug': 'xhr' })
      const setSpy = vi.spyOn(XMLHttpRequest.prototype, 'setRequestHeader')
      const xhr = new XMLHttpRequest()
      xhr.open('GET', '/api')
      xhr.send()
      expect(setSpy).toHaveBeenCalledWith('X-Debug', 'xhr')
      setSpy.mockRestore()
    }
    finally {
      // __resetIntercept 会恢复到 no-op；再手动还原为真正的原生实现
      __resetIntercept()
      XMLHttpRequest.prototype.send = nativeSend
    }
  })
})
