import type { IconPosition } from './types';
/** 图标位置 -> fixed 定位样式 */
export declare const ICON_POSITIONS: Record<IconPosition, string>;
/**
 * 面板全部样式（见 panel.css），注入到 shadow root 下的 <style>，避免污染宿主页面。
 * 构建时经 lightningcss 压缩。
 */
export declare const CSS: string;
