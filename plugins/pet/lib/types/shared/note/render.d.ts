import { type NoteListQuery } from './format.ts';
import type { NotePanelParts } from './parts.ts';
import { type MarkdownAction } from './toolbar.ts';
import type { NoteItem } from './types.ts';
/** 清单条目上的交互回调。 */
export interface NoteListHandlers {
    /** 打开某一篇。 */
    onOpen: (note: NoteItem) => void;
}
/** 详情屏上除输入之外的交互回调。 */
export interface NoteDetailHandlers {
    onBack: () => void;
    onTogglePin: (next: boolean) => void;
    onToggleArchive: (next: boolean) => void;
    onDelete: () => void;
    onToggleEdit: () => void;
    onToolbar: (action: MarkdownAction) => void;
    onPickTodo: () => void;
}
/**
 * 切换两屏。
 *
 * @param parts - 面板元素。
 * @param view - 要显示的那一屏。
 */
export declare function showNoteView(parts: NotePanelParts, view: 'list' | 'detail'): void;
/** 清单屏的一次绘制输入：元素、数据、条件、回调与时钟。 */
export interface NoteListView {
    /** 面板元素。 */
    parts: NotePanelParts;
    /** 全量清单（未筛选）。 */
    notes: readonly NoteItem[];
    /** 当前查询条件。 */
    query: NoteListQuery;
    /** 条目回调。 */
    handlers: NoteListHandlers;
    /** 当前时刻，用于相对时间。 */
    now: number;
    /** 待办 id → 标题，用于行内显示「关联『xxx』」。 */
    todoTitles: ReadonlyMap<string, string>;
}
/**
 * 画清单（或空态）。
 *
 * @param view - 清单、查询条件、回调与时钟。
 */
export declare function renderNoteList(view: NoteListView): void;
/** 详情屏的一次绘制输入。 */
export interface NoteDetailView {
    /** 面板元素。 */
    parts: NotePanelParts;
    /** 当前笔记。 */
    note: NoteItem;
    /** true = 编辑态（title 与正文可改，工具条可见）。 */
    editing: boolean;
    /** 关联待办的标题；undefined 表示未关联或找不到。 */
    todoTitle: string | undefined;
    /** 详情屏回调。 */
    handlers: NoteDetailHandlers;
}
/**
 * 画详情屏。
 *
 * @param view - 笔记、编辑态、关联待办标题与回调。
 */
export declare function renderNoteDetail(view: NoteDetailView): void;
/**
 * 让正文框按内容长高。
 *
 * 编辑态与阅读态必须共用同一个滚动区（正文容器）：textarea 一旦固定高度就会自己再画一条
 * 竖向滚动条，用户看到的就是「文本框一条 + 整块一条」。所以它不滚，长高，由外层滚。
 *
 * @param box - 正文编辑框。
 */
export declare function syncNoteTextareaHeight(box: HTMLTextAreaElement): void;
/**
 * 写一行错误（传 null 清掉）。
 *
 * @param parts - 面板元素。
 * @param message - 要展示的文案；null 表示清空。
 */
export declare function setNoteError(parts: NotePanelParts, message: string | null): void;
/**
 * 忙碌态：把输入与主要按钮禁用，避免自动保存连环触发。
 *
 * @param parts - 面板元素。
 * @param busy - true = 正在提交。
 */
export declare function setNoteBusy(parts: NotePanelParts, busy: boolean): void;
/** 菜单条目。 */
export interface NoteMenuEntry {
    label: string;
    active?: boolean;
    danger?: boolean;
    separator?: boolean;
    onPick: () => void;
}
/**
 * 这一下是不是点在「当前菜单的锚点」上。
 *
 * 锚点的点击是开关语义，按下时不能先把菜单关掉：否则 mousedown 关、click 又开，
 * 表现就是「点同一个按钮永远收不起来」。
 *
 * @param parts - 面板元素。
 * @param target - 事件目标。
 * @returns 是锚点时为 true。
 */
export declare function isNoteMenuAnchor(parts: NotePanelParts, target: EventTarget | null): boolean;
/**
 * 在锚点下方打开自绘菜单；对同一个锚点再次调用则是收起。
 *
 * 用绝对定位而不是原生 select：原生控件在桌面端会被渲染成系统深色控件，与面板视觉完全不搭。
 * 位置按菜单**自身尺寸**夹进面板：面板 `overflow:hidden`，只夹左缘不够——锚点靠右时
 * 菜单仍会伸出面板被裁掉；下方放不下时翻到锚点上方。
 *
 * @param parts - 面板元素。
 * @param anchor - 贴着哪个元素展开。
 * @param entries - 菜单项。
 */
export declare function openNoteMenu(parts: NotePanelParts, anchor: HTMLElement, entries: readonly NoteMenuEntry[]): void;
/**
 * 显示某个按钮的悬浮提示。
 *
 * 文字取按钮的 `data-tip`；位置按提示自身尺寸夹进面板（面板 `overflow:hidden`，超出的会被裁）：
 * 横向以按钮中心对齐后夹回面板，纵向优先贴按钮下方，放不下翻到上方。
 *
 * @param parts - 面板元素。
 * @param anchor - 触发提示的按钮。
 */
export declare function showNoteTip(parts: NotePanelParts, anchor: HTMLElement): void;
/**
 * 收起悬浮提示。
 *
 * @param parts - 面板元素。
 */
export declare function hideNoteTip(parts: NotePanelParts): void;
/**
 * 关掉菜单。
 *
 * @param parts - 面板元素。
 */
export declare function closeNoteMenu(parts: NotePanelParts): void;
