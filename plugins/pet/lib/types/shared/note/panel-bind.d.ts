import { type NotePanelContext } from './panel-context.ts';
import type { NoteData } from './panel-data.ts';
import type { NoteSaver } from './panel-save.ts';
import type { NoteViews } from './panel-views.ts';
/** 面板外壳交给绑定层的两个出口。 */
export interface PanelBindHandlers {
    /** 关闭面板（点 ✕、点面板外、Esc 到顶）。 */
    onClose: () => void;
    /** 切到待办面板；参数是当前笔记关联的待办 id（未关联时为空串）。 */
    onOpenTodo: (todoId: string) => void;
}
/**
 * 挂上全部监听。
 *
 * @param ctx - 共享上下文（含根节点与骨架）。
 * @param views - 渲染层：搜索与筛选改完条件后由它重画。
 * @param saver - 保存器：输入与失焦落到它身上。
 * @param data - 动作层：新建走它。
 * @param handlers - 关闭与跳转待办两个出口，以及「这一下算点在里面吗」的判定。
 * @returns 解绑函数；调用后不再有任何监听留在文档上。
 */
export declare function bindPanelEvents(ctx: NotePanelContext, views: NoteViews, saver: NoteSaver, data: NoteData, handlers: PanelBindHandlers & {
    /** 这一下落点是否该让面板留着（点宠物本体不收起）；缺省一律算点在外面。 */
    keepOpenOn?: (target: EventTarget | null) => boolean;
}): () => void;
