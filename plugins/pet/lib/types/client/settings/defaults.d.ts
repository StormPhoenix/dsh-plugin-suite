/**
 * 内置默认值的读取：设置页「恢复默认」的取值来源，只在装配时取一次。
 * 与成品配置共用同一套解析（`readMainConfig`），所以默认值不需要前端再抄一份。
 * 读不到（接口失败 / 业务失败）时返回 `null`，卡片的恢复按钮随之禁用。
 * @module dsh-pet/src/client/settings/defaults
 */
import { type MainConfigPatch } from './config/index.ts';
import type { SettingsRuntime } from './runtime.ts';
/**
 * 造「读一次内置默认值」的 hook。
 *
 * @param rt - 只用到 `useState` / `useEffect`。
 * @returns 默认值补丁；还没加载到或读取失败时为 `null`。
 */
export declare function createDefaults(rt: Pick<SettingsRuntime, 'useState' | 'useEffect'>): () => MainConfigPatch | null;
