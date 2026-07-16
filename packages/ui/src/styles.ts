import type { IconPosition } from './types'
// CSS 从独立文件以字符串导入：构建时由 lightningcss 压缩，运行时注入 <style>。
import cssText from './panel.css?inline'

/** 图标位置 -> fixed 定位样式 */
export const ICON_POSITIONS: Record<IconPosition, string> = {
  'bottom-center': 'left:50%;bottom:24px;transform:translateX(-50%)',
  'bottom-left': 'left:24px;bottom:24px',
  'bottom-right': 'right:24px;bottom:24px',
  'top-left': 'left:24px;top:24px',
  'top-right': 'right:24px;top:24px',
  'center-left': 'left:24px;top:50%;transform:translateY(-50%)',
  'center-right': 'right:24px;top:50%;transform:translateY(-50%)',
}

/**
 * 面板全部样式（见 panel.css），注入到 shadow root 下的 <style>，避免污染宿主页面。
 * 构建时经 lightningcss 压缩。
 */
export const CSS = cssText
