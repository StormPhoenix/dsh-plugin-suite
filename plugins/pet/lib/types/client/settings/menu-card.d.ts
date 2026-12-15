/**
 * 设置页「右键菜单」卡：一行摘要 + 下拉面板（面板本体在 ./menu-panel）。
 *
 * 只改内存里的顺序数组，随页面「保存」整包写入；不碰磁盘。
 * 面板用 fixed 定位并按可视空间上翻：设置页在滚动容器里，向下开会被窗口底边裁掉。
 * @module dsh-pet/src/client/settings/menu-card
 */
import type { FunctionComponent } from 'react';
import type { SettingsRuntime } from './runtime.ts';
/** 卡的输入。 */
export interface MenuCardProps {
    /** 保存中或配置未就绪时禁用全部控件。 */
    readonly busy: boolean;
    /** 条目级 `menu`；空数组表示默认（全显示、目录顺序）。 */
    readonly value: readonly string[];
    readonly onChange: (next: readonly string[]) => void;
}
/**
 * 造「右键菜单」卡。
 *
 * @param rt - 注入的 react 能力与翻译函数。
 * @returns 卡片组件。
 */
export declare function makeMenuCard(rt: SettingsRuntime): FunctionComponent<MenuCardProps>;
