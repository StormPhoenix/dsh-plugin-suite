import type { BalanceProvider } from '../types.ts';
/** OpenCode Go 的 id；配置项 `balanceProvider` 的取值之一。 */
export declare const OPENCODE_GO_PROVIDER_ID = "opencode-go";
/** OpenCode Go 的内置定义。 */
export declare const opencodeGo: BalanceProvider;
/**
 * 确保内置实现在注册表里；重复调用无副作用（多次装配、热重载都会经过这里）。
 *
 * 已经注册过时直接返回，不去覆盖同 id 的另一份。
 */
export declare function ensureOpencodeGoProvider(): void;
