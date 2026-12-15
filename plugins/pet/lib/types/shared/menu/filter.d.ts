/**
 * 一级右键菜单的选显与排序：把条目级 `menu` 数组套到已拼好的菜单树上。
 *
 * 只裁一级——配置写的就是一级，动作/配图内部的池与图不受影响。
 * 列出即显示、数组顺序即显示顺序；未知键静默忽略，重复键只认第一次。
 * @module dsh-pet/src/shared/menu/filter
 */
import type { MenuNode } from './types.ts';
/**
 * 节点在一级配置里的键。
 *
 * @param node - 一级节点。
 * @returns 叶子取 `action`（wake 归一为 sleep），分支取 `id`（没有 id 时退回 label）；都取不到时 undefined。
 */
export declare function menuKeyOf(node: MenuNode): string | undefined;
/**
 * 按配置裁一级菜单。
 *
 * @param tree - 已按默认顺序拼好的一级节点。
 * @param menu - 条目级配置；缺省或空数组表示不裁，原样返回入参。
 * @returns 新数组；配置里没有一个键命中时为**空数组**——调用方据此不弹菜单。
 */
export declare function applyMenuConfig(tree: MenuNode[], menu: readonly string[] | undefined): MenuNode[];
