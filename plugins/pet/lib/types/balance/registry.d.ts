/**
 * 余额服务商注册表：内置与第三方共用一张多槽表。
 *
 * 插入顺序即注册顺序，目录按它输出；注销只删自己那条，迟到的注销不会顶掉后来者。
 * 只登记与查找：不取数、不解析凭证、不读配置。内置也走这里注册，注册表里没有它的分支。
 * @module dsh-pet/src/host/balance/registry
 */
import { type BalanceCatalog, type BalanceProvider } from './types.ts';
/**
 * 注册一个余额服务商。
 *
 * @param def - 定义；`id` 已被占用时拒绝，不做覆盖。
 * @returns 注销函数；只在「当前仍是这一份」时才清空自己那条。
 * @throws {TypeError} 定义不合法或 `id` 已被注册时。
 */
export declare function registerBalanceProvider(def: BalanceProvider): () => void;
/**
 * 按 id 查找定义。
 *
 * @param provider - 配置里写的 provider id。
 * @returns 命中时给出定义；未注册返回 `undefined`。
 */
export declare function resolveBalanceProvider(provider: string): BalanceProvider | undefined;
/**
 * 当前可用的服务商目录；Cordis `list()` 与 `GET /balance/providers` 共用这一份。
 * @returns 按注册顺序排列；没有注册时 `providers` 为空数组。
 */
export declare function listBalanceProviders(): BalanceCatalog;
/**
 * 清空注册，供测试隔离用例；内置由装配层重新 ensure。
 * @internal
 */
export declare function resetBalanceProviders(): void;
