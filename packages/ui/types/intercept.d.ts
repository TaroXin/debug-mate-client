/**
 * 全局请求拦截：统一为页面所有 fetch / XMLHttpRequest 注入请求头。
 *
 * headers 既可以是静态对象，也可以是一个函数（每次请求求值，便于注入动态 token）。
 * 返回一个卸载函数，调用后恢复原生实现。
 *
 * 这是一个「内置公开」函数——它不出现在调试面板里，但作为公开 API 导出，
 * 供外部在自定义请求逻辑时引用做请求注入。
 */
export type HeaderProvider = Record<string, string> | (() => Record<string, string>);
/**
 * 注册一组请求头注入。可多次调用叠加。
 * @returns 取消该组注入的函数
 *
 * @example
 * interceptRequest({ 'X-Debug': '1' })
 * interceptRequest(() => ({ Authorization: `Bearer ${getToken()}` }))
 */
export declare function interceptRequest(provider: HeaderProvider): () => void;
/** 恢复所有被替换的原生实现。 */
export declare function restore(): void;
/** 测试辅助：清空所有 provider 并恢复原生。 */
export declare function __resetIntercept(): void;
