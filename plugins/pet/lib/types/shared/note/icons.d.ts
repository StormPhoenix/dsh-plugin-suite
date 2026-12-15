/**
 * 笔记面板的图标集：手写内联 SVG。
 *
 * 为什么不用 emoji：emoji 的形状取决于系统 emoji 字体，桌面端（Chromium）与网页端、不同 Windows 版本
 * 画出来都不一样，`🗄` 这类尤其容易渲染成「看不出是什么」的方块；而且 emoji 无法可靠跟随 `currentColor`，
 * 「删除要红、其余要灰」这种诉求根本表达不出来。
 *
 * 为什么不引图片或图标库：图标只是几十个字符的路径数据，随 shared-core 一起打包，不增加安装体积、
 * 没有授权问题、任意 DPI 都清晰，也省掉了「素材缺失时退化成占位图」的分支。
 *
 * 路径都是 24×24 网格上的基础几何（直线、折线、矩形、圆），描边统一 1.8、端点为圆头，
 * 由 {@link createNoteIcon} 构造。数据与构造分开是为了让「每个图标都有路径」这件事可以脱离 DOM 断言。
 * @module dsh-pet/src/shared/note/icons
 */
/** 图标的语义名。 */
export type NoteIconName = 
/** 返回列表（左尖角）。 */
'back'
/** 跳到待办面板（清单 + 勾）。 */
 | 'todo'
/** 置顶（图钉）。 */
 | 'pin'
/** 归档（收纳盒 + 指向盒内的向下箭头）。 */
 | 'archive'
/** 删除（垃圾桶）。 */
 | 'trash'
/** 编辑（铅笔）。 */
 | 'edit'
/** 预览（眼睛）。 */
 | 'preview'
/** 笔记（纸张 + 横线）：待办面板头部那颗「打开笔记」用它。 */
 | 'note'
/** 关闭面板（叉）。 */
 | 'close';
/** 一个图标的画法：若干 `d` 路径 + 若干圆。 */
export interface NoteIconShape {
    /** 路径数据（`<path d="...">`）。 */
    paths: readonly string[];
    /** 圆：`[cx, cy, r]`。 */
    circles?: readonly (readonly [number, number, number])[];
    /** 是否用「实心」方式画（目前只有置顶用到，保留扩展位）。 */
    filled?: boolean;
}
/**
 * 图标画法表。
 *
 * 删与改刻意保持同一种「物体轮廓」画法：垃圾桶是盖 + 桶身 + 两条竖线，
 * 归档是顶盖 + 盒身 + 向内的箭头，二者在 24px 下不会互相认错。
 */
export declare const NOTE_ICON_SHAPES: Readonly<Record<NoteIconName, NoteIconShape>>;
/**
 * 造一个图标元素。
 *
 * 描边用 `currentColor`：颜色由外层按钮的 `color` 决定（删除按钮给红色即可），
 * 图标本身不认识主题。
 *
 * @param name - 图标语义名。
 * @param sizePx - 渲染尺寸（px）；缺省 1em，随外层字号缩放。
 * @returns 可直接 append 的 SVG 元素。
 */
export declare function createNoteIcon(name: NoteIconName, sizePx?: number): SVGElement;
