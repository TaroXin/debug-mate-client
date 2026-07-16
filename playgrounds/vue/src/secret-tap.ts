/**
 * 连续点击彩蛋：在指定元素上连续点击 count 次（每次间隔不超过 gap 毫秒）后触发回调。
 * 用于隐藏式开启调试面板——点击页面标题 5 次即挂载。
 *
 * @returns 解绑函数
 */
export function onQuintupleClick(
  el: HTMLElement,
  onReach: () => void,
  count = 5,
  gap = 800,
): () => void {
  let clicks = 0
  let timer: ReturnType<typeof setTimeout> | null = null

  const handler = (): void => {
    clicks++
    if (timer)
      clearTimeout(timer)
    if (clicks >= count) {
      clicks = 0
      onReach()
      return
    }
    // 超过间隔未再点击则重置计数
    timer = setTimeout(() => (clicks = 0), gap)
  }

  el.addEventListener('click', handler)
  return () => {
    el.removeEventListener('click', handler)
    if (timer)
      clearTimeout(timer)
  }
}
