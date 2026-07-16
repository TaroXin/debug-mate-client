import type { Store } from './store';
import type { MountOptions } from './types';
/**
 * 面板 UI 控制器。纯 DOM，样式隔离在 shadow root 内。
 * 负责挂载图标、按需渲染面板、并把控件与 Store 双向绑定。
 */
export declare class Panel {
    private store;
    private host;
    private root;
    private wrap;
    private mask;
    private opened;
    private unsubscribe;
    /** 面板打开期间，各控件对字段值变化的订阅，close 时统一清理 */
    private fieldUnsubs;
    private opts;
    constructor(store: Store);
    mount(container: HTMLElement, options: MountOptions): void;
    unmount(): void;
    isMounted(): boolean;
    isOpen(): boolean;
    open(): void;
    close(): void;
    private clearFieldSubs;
    toggle(): void;
    private renderFab;
    private renderPanel;
    private buildHead;
    private buildBody;
    private buildRow;
    private buildControl;
}
