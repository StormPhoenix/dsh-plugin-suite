import { type NotePanelContext } from './panel-context.ts';
import { type MarkdownAction } from './toolbar.ts';
import type { NoteSaver } from './panel-save.ts';
/** 渲染层对外的面。 */
export interface NoteViews {
    /** 重画列表屏（含计数与筛选按钮的状态）。 */
    paintList(): void;
    /** 重画详情屏；选中项已消失时退回列表。 */
    paintDetail(): void;
    /** 切屏（只动 `is-on`，不改选中项）。 */
    showView(view: 'list' | 'detail'): void;
    /** 打开某一篇；`edit` 为真时直接进编辑态（新建后走这条）。 */
    openDetail(noteId: string, edit: boolean): void;
    /** 回列表：先落盘未提交的改动。 */
    backToList(): Promise<void>;
    /** 切阅读 / 编辑：进阅读态前必须先落盘。 */
    toggleEdit(): Promise<void>;
    /** 工具条动作：纯文本变换后写回 textarea 与草稿。 */
    runToolbar(action: MarkdownAction): void;
    /** 重新拉两份清单并重画。 */
    reload(): Promise<void>;
    /** 按待办筛选：一篇就直达，多篇进筛选列表。 */
    openNotesForTodo(todoId: string): void;
    /** 打开某一篇（清单未就绪时先取一次）。 */
    showNote(noteId: string): void;
    /** 打开筛选项菜单。 */
    openFilterMenu(): void;
    /** 打开关联待办菜单。 */
    openTodoMenu(): void;
    /** 建立 / 解除与待办的关联。 */
    setTodoLink(todoId: string | null): void;
    /** 首次挂载：先摆「加载中…」，再取数。 */
    bootstrap(): void;
}
/**
 * 造渲染层。
 *
 * @param ctx - 共享上下文。
 * @param saver - 自动保存器：回列表与切预览前都要先 flush。
 * @returns 渲染、两屏切换与两个菜单的全部入口。
 */
export declare function createNoteViews(ctx: NotePanelContext, saver: NoteSaver): NoteViews;
