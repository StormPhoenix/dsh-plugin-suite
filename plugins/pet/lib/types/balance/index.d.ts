import { type AccountBalanceSnapshot, type BalanceResult } from './types.ts';
export { listBalanceProviders, registerBalanceProvider, resetBalanceProviders, resolveBalanceProvider, } from './registry.ts';
export { DEFAULT_BALANCE_TIMEOUT_MS } from './types.ts';
/**
 * 按当前服务商查询余额。
 *
 * @param provider - 当前服务商 id；未注册即 `unsupported`，不做别名或回退。
 * @param resolveKey - 凭证解析：ref 名 → key；只对声明了 `credential.mode === 'ref'` 的服务商调用。
 * @param resolveAccount - 账号余额查询；只交给声明了 `credential.mode === 'none'` 的服务商。
 * @returns 成功、不支持、缺凭证或抓取失败；失败绝不返回伪造数字。
 */
export declare function queryBalance(provider: string, resolveKey: (ref: string) => Promise<string | undefined>, resolveAccount?: () => Promise<AccountBalanceSnapshot | null | undefined>): Promise<BalanceResult>;
/** 对外再导出：调用方（宿主与测试）只需认这一个入口。 */
export { parseAccountBalance } from './providers/deepseek-account.ts';
export { parseCommandCode } from './providers/commandcode.ts';
export type { AccountBalanceSnapshot, BalanceCatalog, BalanceFetchContext, BalanceProvider, BalanceResult, BalanceShape, BalanceSuccess, CredentialSpec, CustomBalance, CustomNode, CustomTag, MoneyBalance, PointsBalance, PricingTier, WindowsUsage, } from './types.ts';
