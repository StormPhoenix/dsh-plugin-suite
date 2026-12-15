/**
 * 外观与字体卡（全局默认）：字体种类、字号、是否跟随宠物说话。
 * 字体种类作用于现在用软糖体的全部文字；字号只作用于气泡与悬浮提示，对话窗与得分弹窗不变。
 * 与其余全局默认同语义：只改本地状态，随「保存」整包写入。
 * @module dsh-pet/src/client/settings/font-card
 */
import type { FunctionComponent } from 'react';
import type { FontConfig } from '../../shared/types.ts';
import type { SettingsRuntime } from './runtime.ts';
/** 字体卡的输入。 */
export interface FontCardProps {
    /** 保存中或配置未就绪时禁用全部控件。 */
    busy: boolean;
    /** 当前字体配置。 */
    font: FontConfig;
    /** 改字体配置的若干字段。 */
    onChange: (patch: Partial<FontConfig>) => void;
    /** 内置默认字体；读不到时「恢复默认」按钮禁用。 */
    defaults: FontConfig | null;
    /** 恢复默认：外壳先弹确认，确认后填表并立即保存。 */
    onReset: (next: FontConfig) => void;
    /** 笔记面板的整体缩放倍率（配置项，缺省 1）。 */
    notePanelScale: number;
    /** 改笔记面板缩放倍率。 */
    onNotePanelScaleChange: (next: number) => void;
}
/**
 * 造外观与字体卡。
 *
 * @param rt - 注入的 react 能力与翻译函数。
 * @returns 卡片组件。
 */
export declare function makeFontCard(rt: SettingsRuntime): FunctionComponent<FontCardProps>;
