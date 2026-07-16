/**
 * 控件类型。
 * - text/number/switch/select/slider/color 都对应一个「变量」，会出现在面板中并可实时修改。
 * - button 是一个动作，点击触发一次回调，不承载值。
 */
export type FieldComponent = 'text' | 'number' | 'switch' | 'select' | 'slider' | 'color' | 'button';
export interface SelectOption {
    label: string;
    value: string | number;
}
/**
 * 声明一个调试变量（或动作）的配置。
 * 兼容既有用法：
 *   DevSettings.need('block-task-interval', {
 *     label: '锁屏时间(秒)',
 *     component: 'text',
 *     initialValue: 60 * 15,
 *   })
 */
export interface FieldConfig<T = any> {
    /** 面板上显示的名字，不传则回退到 key */
    label?: string;
    /** 控件类型，默认 text */
    component?: FieldComponent;
    /** 初始值（首次声明时生效；已持久化的值优先） */
    initialValue?: T;
    /** select 的候选项 */
    options?: SelectOption[];
    /** slider/number 的范围与步长 */
    min?: number;
    max?: number;
    step?: number;
    /** 分组名，用于面板归类，不传归入「默认」组 */
    group?: string;
    /** 是否持久化到 localStorage，默认继承全局配置（默认 true） */
    persist?: boolean;
    /** button 组件的点击回调 */
    onClick?: () => void;
    /** 变量值变化时的回调（等价于 subscribe） */
    onChange?: (value: T) => void;
    /** 排序权重，越小越靠前 */
    order?: number;
}
/** 面板悬浮图标的位置 */
export type IconPosition = 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'center-left' | 'center-right';
export interface MountOptions {
    /**
     * 挂载容器，不传则默认挂到 document.body。
     * 挂件始终以 fixed 悬浮在视口，与容器无关。
     */
    target?: string | HTMLElement;
    /** 悬浮图标位置，默认 bottom-center */
    iconPosition?: IconPosition;
    /** 是否显示悬浮图标，默认 true。设为 false 时只能靠 open()/toggle() 打开 */
    showIcon?: boolean;
    /** 面板标题，默认 Debug Mate */
    title?: string;
    /** 变量值是否默认持久化到 localStorage，默认 true */
    persist?: boolean;
    /** localStorage key 前缀，默认 __debug_mate__ */
    storagePrefix?: string;
}
/**
 * enableWhen() 的触发配置。工具默认隐藏、不挂载；
 * 满足任一触发条件时才挂载出图标。业务方也可完全跳过它，直接调用 mount()。
 */
export interface EnableOptions extends MountOptions {
    /**
     * 在 window 上暴露一个「一键挂载」的控制台命令，测试人员在 DevTools 里调用即可挂载。
     * 传 true 用默认命令名 `__enableDebugMate`；传字符串自定义命令名。默认 true。
     */
    console?: boolean | string;
    /**
     * localStorage 开关：存在该键（值不为 '0'/'false'）时自动挂载。
     * 例如 storageKey:'__debug_mate_on'，测试人员设一次刷新后长期生效。
     */
    storageKey?: string;
    /** URL 查询参数：存在该参数（值不为 '0'/'false'）时挂载，例如 urlParam:'debug'。 */
    urlParam?: string;
    /**
     * 自定义触发器：拿到 mount 函数，自行决定何时调用（如绑定隐藏手势、埋点等）。
     * 返回一个清理函数用于解绑。
     */
    trigger?: (mount: () => void) => void | (() => void);
}
/** need() 返回的响应式句柄 */
export interface FieldHandle<T = any> {
    readonly key: string;
    /** 当前值 */
    readonly value: T;
    /** 读取当前值 */
    get: () => T;
    /** 写入新值（会触发订阅与面板同步） */
    set: (value: T) => void;
    /** 订阅值变化，返回取消订阅函数 */
    subscribe: (cb: (value: T) => void) => () => void;
}
