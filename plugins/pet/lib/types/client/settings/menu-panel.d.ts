/**
 * 「右键菜单」卡的下拉面板：已显示段（拖动或键盘调序）、未显示段（点击加回）。
 *
 * 只管列表交互与让位动画；开合、定位、点外关闭都在 menu-card。
 * 重排后按 FLIP 补位：改顺序前记矩形，渲染后用 transform 补一次，不逐帧算。
 * @module dsh-pet/src/client/settings/menu-panel
 */
import type { FunctionComponent } from 'react';
import type * as ReactNS from 'react';
import { type MenuSelectionRow } from '../../shared/menu/selection.ts';
import type { SettingsRuntime } from './runtime.ts';
/** 面板的输入。 */
export interface MenuPanelProps {
    /** 全部行（已显示在前、未显示在后）。 */
    readonly rows: readonly MenuSelectionRow[];
    /** 保存中时禁用一切交互。 */
    readonly busy: boolean;
    /** 列表容器：定位由外层负责，FLIP 需要在这里量矩形。 */
    readonly listRef: ReactNS.MutableRefObject<HTMLDivElement | null>;
    readonly onChange: (next: readonly MenuSelectionRow[]) => void;
}
/**
 * 造下拉面板。
 *
 * @param rt - 注入的 react 能力与翻译函数。
 * @returns 面板组件。
 */
export declare function makeMenuPanel(rt: SettingsRuntime): FunctionComponent<MenuPanelProps>;
