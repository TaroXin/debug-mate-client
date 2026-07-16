import type { EnableOptions, FieldConfig, FieldHandle, MountOptions } from './types';
import { interceptRequest, restore } from './intercept';
export { interceptRequest, restore } from './intercept';
export type { EnableOptions, FieldComponent, FieldConfig, FieldHandle, IconPosition, MountOptions, SelectOption, } from './types';
/**
 * DevSettings —— 简约调试控制面板。
 *
 * @example
 * import { DevSettings } from '@debug-mate/ui'
 *
 * const interval = DevSettings.need('block-task-interval', {
 *   label: '锁屏时间(秒)',
 *   component: 'text',
 *   initialValue: 60 * 15,
 * })
 * console.log(interval.value)        // 读取
 * interval.subscribe(v => ...)       // 实时响应
 *
 * DevSettings.mount({ iconPosition: 'bottom-right' })
 * DevSettings.toggle()               // 绑定快捷键打开/关闭面板
 */
declare class DevSettingsImpl {
    private store;
    private panel;
    private pendingOptions;
    /**
     * 声明（或复用）一个调试变量。已声明过的 key 会复用其当前值并合并配置。
     * 返回一个响应式句柄，可 get/set/subscribe。
     */
    need<T = any>(key: string, config?: FieldConfig<T>): FieldHandle<T>;
    /** 读取某个变量的当前值。 */
    get<T = any>(key: string): T;
    /** 写入某个变量的值，会实时同步到面板与订阅者。 */
    set<T = any>(key: string, value: T): void;
    /** 订阅某个变量的变化，返回取消订阅函数。 */
    subscribe<T = any>(key: string, cb: (value: T) => void): () => void;
    /**
     * 挂载面板到页面。默认挂到 body，悬浮图标在底部居中。
     * 可在挂载前多次调用 need()，也可挂载后再声明——面板会实时更新。
     */
    mount(options?: MountOptions): void;
    /**
     * 声明「何时挂载」——工具默认隐藏、不挂载，满足任一触发条件时才挂载出图标。
     *
     * 主用法是业务方在需要时直接调用 mount()；enableWhen 则把常见的
     * 「测试人员自行开启」入口收敛成一处：默认在控制台暴露命令，另可用
     * localStorage 开关 / URL 参数 / 自定义手势触发。多次触发只挂载一次。
     *
     * @returns 取消所有触发器注册的函数
     *
     * @example
     * // 控制台输入 __enableDebugMate() 即挂载
     * DevSettings.enableWhen()
     * // 或：URL 带 ?debug=1、或本地存了开关时自动挂载
     * DevSettings.enableWhen({ urlParam: 'debug', storageKey: '__debug_mate_on' })
     */
    enableWhen(options?: EnableOptions): () => void;
    /** 卸载面板（保留变量数据）。 */
    unmount(): void;
    /** 打开面板。可绑定到快捷键。 */
    open(): void;
    /** 关闭面板。 */
    close(): void;
    /** 切换面板开合。 */
    toggle(): void;
    /** 面板当前是否打开。 */
    isOpen(): boolean;
    /**
     * 全局请求头注入（内置公开函数，不出现在面板 UI 中）。
     * 见 {@link interceptRequest}。
     */
    interceptRequest: typeof interceptRequest;
    /** 恢复被拦截的原生 fetch/XHR。 */
    restore: typeof restore;
    /** 配置默认挂载选项（在 mount 之前调用）。 */
    config(options: MountOptions): void;
    /** 卸载面板并清空所有已声明变量（用于热重载 / 测试隔离）。 */
    reset(): void;
}
export declare const DevSettings: DevSettingsImpl;
export type DevSettingsType = DevSettingsImpl;
