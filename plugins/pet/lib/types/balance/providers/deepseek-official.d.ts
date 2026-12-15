import type { BalanceProvider } from '../types.ts';
/** 官方 API Key 路由的 id；独立模式据此判断余额那把 key 是不是 DeepSeek 的。 */
export declare const DEEPSEEK_OFFICIAL_PROVIDER_ID = "deepseek-official";
/** DeepSeek 官方 API Key 路由的内置定义。 */
export declare const deepseekOfficial: BalanceProvider;
/**
 * 确保内置实现在注册表里；重复调用无副作用（多次装配、热重载都会经过这里）。
 *
 * 已经注册过时直接返回，不去覆盖同 id 的另一份——那会让已选的服务商在背后换实现。
 */
export declare function ensureDeepseekOfficialProvider(): void;
