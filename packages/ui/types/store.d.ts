import type { FieldConfig } from './types';
export interface FieldEntry {
    key: string;
    config: Required<Pick<FieldConfig, 'label' | 'component'>> & FieldConfig;
    value: any;
    /** 每个字段的订阅者 */
    listeners: Set<(value: any) => void>;
    /** 声明顺序，用于稳定排序 */
    seq: number;
}
type GlobalListener = () => void;
/**
 * 变量存储：负责保存所有 need() 声明的字段、值、订阅关系与持久化。
 * 与 UI 完全解耦，便于单测。
 */
export declare class Store {
    private fields;
    private globalListeners;
    private seq;
    persist: boolean;
    storagePrefix: string;
    private storageKey;
    private readPersisted;
    private writePersisted;
    /** 声明或复用一个字段。重复声明同 key 会合并配置但保留已有值。 */
    define(key: string, config: FieldConfig): FieldEntry;
    has(key: string): boolean;
    get(key: string): any;
    /** 写入值，触发字段订阅、onChange 与全局监听。value 相同则跳过。 */
    set(key: string, value: any): void;
    subscribe(key: string, cb: (value: any) => void): () => void;
    /** 监听「字段集合结构」变化（define 时新增/合并），用于面板重建。值变化不在此列。 */
    subscribeGlobal(cb: GlobalListener): () => void;
    private notifyGlobal;
    /** 按 group + order + seq 稳定排序，返回所有字段。 */
    list(): FieldEntry[];
    /** 清空存储并恢复默认配置（主要用于测试 / 热重载隔离）。 */
    reset(): void;
}
export {};
