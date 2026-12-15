/**
 * 「长期记忆」卡：用哪个记忆实现，以及内置 PowerContext 的连接参数。
 *
 * 实现 id 来自宿主注册表，不硬编码；地址、令牌、查询优化只属于 PowerContext，选中别家时整块不渲染。
 * 都只改本地状态，随「保存」整包写入；配置里是同一个 `memory` 段。
 * @module dsh-pet/src/client/settings/memory-card
 */
import type { FunctionComponent } from 'react';
import type { MemoryConfig, PowerContextConfig } from '../../shared/memory.ts';
import type { SettingsRuntime } from './runtime.ts';
/** 记忆卡的输入。 */
export interface MemoryCardProps {
    /** 保存中或配置未就绪时禁用全部控件。 */
    readonly busy: boolean;
    /** 当前记忆实现 id。 */
    readonly provider: string;
    /** 可选实现；为空时下拉只显示当前值（列表还没拉回来或拉取失败）。 */
    readonly providers: readonly {
        readonly id: string;
        readonly name: string;
    }[];
    /** 切换记忆实现。 */
    readonly onProviderChange: (value: string) => void;
    /** PowerContext 连接参数；只有选中该实现时才有输入框。 */
    readonly powercontext: PowerContextConfig;
    /** 改 PowerContext 的某一项。 */
    readonly onPowerContextChange: (patch: Partial<PowerContextConfig>) => void;
    /** 内置默认值；读不到时「恢复默认」按钮禁用。 */
    readonly defaults: MemoryConfig | null;
    /** 恢复默认：外壳先弹确认，确认后填表并立即保存。 */
    readonly onReset: (next: MemoryConfig) => void;
}
/**
 * 造记忆卡。
 *
 * @param rt - 注入的 react 能力与翻译函数。
 * @returns 卡片组件。
 */
export declare function makeMemoryCard(rt: SettingsRuntime): FunctionComponent<MemoryCardProps>;
