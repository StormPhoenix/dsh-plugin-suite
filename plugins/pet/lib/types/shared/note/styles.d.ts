import type { FontConfig } from '../types.ts';
/** 面板根字号相对气泡字号的比例：与待办面板取同一个值，两块面板并排时字号一致。 */
export declare const NOTE_FONT_SCALE = 0.618;
/** 面板缩放的默认倍率（= 1）。 */
export declare const NOTE_SCALE_DEFAULT = 1;
/** 面板缩放的可选档位：紧凑 / 标准 / 宽松。设置页与两端的取值都从这里来，只在这一处定义。 */
export declare const NOTE_SCALE_PRESETS: readonly [0.85, 1, 1.25];
/** 面板缩放的允许区间：配置里写了离谱的值（0、5、NaN）时夹回来，避免面板撑出屏幕。 */
export declare const NOTE_SCALE_MIN = 0.8;
export declare const NOTE_SCALE_MAX = 1.5;
/**
 * 三档尺寸各自的盒子几何：**只描述宽度与高度，不描述字号**。
 *
 * `widthEm` 是宽度的 em 倍数，基准是面板根字号 `--t`（不是气泡字号 `--f`）。
 * 这一点很关键：旧的宽度就是 `--t*32`，锚 `--t` 才能让标准档**精确**还原加档位之前的宽度
 * （宠物 240px 时 --f 只有 10.9px，但 --t 被抬到 12px，旧宽度是 384px 而不是 320px；
 * 若锚 --f，小宠物下标准档会比原来更窄——正好与「别让它更窄」的诉求相反）。
 * `--t` 本身由 `--f` 推导，所以面板仍然随宠物尺寸与字号等比缩放。
 *
 * `contentEm` 是内容区高度（em，基准同样是 `--t`）。三档递进，
 * 所以「宽松」一定比「标准」高——只加宽不加高的话，多出来的宽度只够让行更长。
 *
 * 数值来源：
 * - 标准 32：加档位之前就是 `calc(var(--t)*32)`，原样保留。
 * - 紧凑 25：在 `--t` 口径下等于 `--f*15.45`（25×0.618），比待办面板的 `--f*14.65` 宽一档，
 *   从源头保证「紧凑不窄于待办」；styles.test 对它做全尺寸区间断言。
 *   没有更贴近待办（24 ≈ 14.83）是因为小宠物下两者只差 3px，留点余量更稳。
 * - 宽松 44：默认宠物下约 572px，内容 24em。
 */
export declare const NOTE_PANEL_BOX: {
    readonly compact: {
        readonly widthEm: 25;
        readonly contentEm: 14;
    };
    readonly standard: {
        readonly widthEm: 32;
        readonly contentEm: 18;
    };
    readonly roomy: {
        readonly widthEm: 44;
        readonly contentEm: 24;
    };
};
/** 档位名：与 NOTE_PANEL_BOX 的键一一对应。 */
export type NotePanelPreset = keyof typeof NOTE_PANEL_BOX;
/**
 * 面板根字号的下限（px）。
 *
 * 面板的根字号本来是「气泡字号 × 0.618」，而气泡字号随宠物尺寸等比缩放：宠物调到 240px 时
 * 根字号只有 6.7px，字小到没法读。文字面板不是装饰，不该跟着宠物一起缩到看不清，
 * 所以这里设一个下限——**先抬到下限，再乘倍率**（顺序很重要：若先乘倍率再夹，
 * 小宠物无论选哪一档都会被夹成同一个值，档位就失去意义了）。
 */
export declare const NOTE_MIN_ROOT_PX = 12;
/**
 * 面板最终使用的根字号（px）。
 *
 * CSS 侧的 `--t` 用同一个口径（`max(12px, var(--f)*0.618)`），桌面端算窗口上边距也走这里——
 * 两处必须同源，否则面板会被窗口上沿切掉。
 *
 * **与尺寸档位无关**：档位只改盒子（见 NOTE_PANEL_BOX），字号只由字号设置决定。
 *
 * @param font - 该宠物的 font 配置，缺失按默认口径。
 * @param size - 该宠物的宽度 px。
 * @returns 面板根字号（px）。
 */
export declare function noteRootFontPx(font: FontConfig | undefined, size: number): number;
/**
 * 把配置里的倍率夹到允许区间。
 *
 * @param raw - 配置值；非有限数字按默认值处理。
 * @returns 落在 [NOTE_SCALE_MIN, NOTE_SCALE_MAX] 内的倍率。
 */
export declare function clampNotePanelScale(raw: unknown): number;
/**
 * 把配置数值就近吸附成档位。
 *
 * 吸附而不是取区间：手写 1.2 与 1.25 应当得到同一档，否则会出现「既不是紧凑也不是宽松」的中间态，
 * 桌面端算上边距与 CSS 又各自解读一次，两边就会错位。
 *
 * @param raw - 配置里的 notePanelScale。
 * @returns 三档之一；非法值按标准档。
 */
export declare function notePanelPresetOf(raw: unknown): NotePanelPreset;
/**
 * 取该档位的盒子几何。
 *
 * @param raw - 配置里的 notePanelScale。
 * @returns 宽度系数、宽度下限与内容区高度（em）。
 */
export declare function notePanelBoxOf(raw: unknown): (typeof NOTE_PANEL_BOX)[NotePanelPreset];
/**
 * 面板竖向预算（em，基准 = 面板根字号）。
 *
 * 系数与 NOTE_CSS 里的 height 表达式逐项对应（`1.23 + 1.615 + <内容> + 0.462 + 1.269`），
 * 刻意写成 CSS 里那串数字的和，而不是各自乘出来的精确值——两边同源，改一处必须改另一处。
 */
export declare const NOTE_PANEL_METRICS: {
    /** 头部：上下内边距 + 标题行。 */
    readonly head: number;
    /** 底部：内边距 + 一行灰字。 */
    readonly footer: number;
};
/**
 * 面板总高度（em，基准 = 面板根字号）。
 *
 * @param raw - 配置里的 notePanelScale；决定内容区取哪一档高度。
 * @returns 头部 + 内容区 + 底部的总 em 数。
 */
export declare function notePanelHeightEm(raw: unknown): number;
/** 面板样式：外框 + 列表屏 + 详情屏 + 共用控件。 */
export declare const NOTE_CSS: string;
/** 把面板样式注入文档一次；重复挂载不会重复插入。 */
export declare function injectNoteCss(): void;
/**
 * 面板占用的窗口上边距（px）：桌面窗口余量必须容得下整块面板，否则面板顶端被窗口上沿切掉。
 *
 * 算法与 {@link todoPanelTopMarginPx} 同口径。面板高度是常量（两屏共用同一高度）：
 * 切列表/详情、展开菜单都不改变窗口尺寸。
 *
 * @param font - 该宠物的 font 配置，缺失按默认口径。
 * @param size - 该宠物的宽度 px。
 * @returns 需要为面板预留的上边距（px）。
 */
export declare function notePanelTopMarginPx(font: FontConfig | undefined, size: number, scale?: number): number;
