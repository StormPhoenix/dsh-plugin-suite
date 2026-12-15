/** 设置页菜单列表的行模型：配置数组 ↔ 「已显示 / 未显示」两段；全勾按目录序时折回空数组（= 没配过）。 */
import { type MenuItemId } from './catalog.ts';
/** 列表里的一行。 */
export interface MenuSelectionRow {
    readonly id: MenuItemId;
    readonly label: string;
    readonly desktopOnly: boolean;
    readonly on: boolean;
}
/**
 * 把配置摊成行。
 *
 * @param selected - 条目级 `menu`；缺省或空数组表示默认（全勾、目录顺序）。
 * @returns 已显示的项按配置顺序在前，未显示的项按目录顺序在后；不在目录里的键被丢弃。
 */
export declare function menuSelectionRows(selected: readonly string[] | undefined): MenuSelectionRow[];
/**
 * 把行折回配置。
 *
 * @param rows - 当前行。
 * @returns 已显示项按行顺序组成的数组；全勾且顺序等于目录顺序时返回空数组（默认）。
 */
export declare function menuSelectionConfig(rows: readonly MenuSelectionRow[]): string[];
/**
 * 拆成面板要画的两段。
 *
 * @param rows - 当前行。
 * @returns `shown` 保持行顺序（即菜单顺序），`hidden` 保持目录顺序。
 */
export declare function splitMenuRows(rows: readonly MenuSelectionRow[]): {
    readonly shown: readonly MenuSelectionRow[];
    readonly hidden: readonly MenuSelectionRow[];
};
/**
 * 勾选或取消某一项，并按面板语义挪位。
 *
 * @param rows - 当前行。
 * @param id - 要改的项。
 * @param on - 显示还是隐藏。
 * @returns 新行数组；重新显示时追加到「已显示」末尾，隐藏时移到「未显示」末尾。
 */
export declare function setMenuRowOn(rows: readonly MenuSelectionRow[], id: MenuItemId, on: boolean): MenuSelectionRow[];
/**
 * 在「已显示」段内把一项挪到另一项的位置。
 *
 * @param rows - 当前行。
 * @param sourceId - 被拖的项。
 * @param targetId - 落点所在的项。
 * @returns 新行数组；任一侧未显示时原样返回。
 */
export declare function moveShownMenuRow(rows: readonly MenuSelectionRow[], sourceId: MenuItemId, targetId: MenuItemId): MenuSelectionRow[];
