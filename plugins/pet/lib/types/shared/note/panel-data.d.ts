/**
 * 笔记面板的动作层：新建、即时改写（置顶 / 归档 / 关联）、删除。
 *
 * 每个动作都是「先落盘未提交的输入 → 发请求 → 重新取数 → 重画」，顺序不能换：
 * reload 会用服务端返回覆盖草稿，先不等于把用户正在打的字冲掉。
 * 只认上下文、渲染层与保存器；禁用态归 render 的 setNoteBusy，这里只调它。
 * @module dsh-pet/src/shared/note/panel-data
 */
import { type NoteResult } from './api.ts';
import type { NotePanelContext } from './panel-context.ts';
import type { NoteSaver } from './panel-save.ts';
import type { NoteViews } from './panel-views.ts';
/** 数据层对外的面。 */
export interface NoteData {
    /** 执行一次即时动作：先 flush，再发请求，成功后重新取数并按需重画详情。 */
    mutate(task: () => Promise<NoteResult<unknown>>): Promise<void>;
    /** 删除当前选中并回到列表。 */
    removeSelected(): Promise<void>;
    /** 新建一篇并直接进编辑态；有「来自待办」筛选时把关联带过去。 */
    createAndEdit(): Promise<void>;
}
/**
 * 造动作层。
 *
 * @param ctx - 共享上下文。
 * @param views - 渲染层：动作成功后由它重画。
 * @param saver - 保存器：动作前先落盘。
 * @returns 三个动作入口。
 */
export declare function createNoteData(ctx: NotePanelContext, views: NoteViews, saver: NoteSaver): NoteData;
