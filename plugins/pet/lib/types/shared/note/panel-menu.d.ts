/**
 * 笔记面板的两个自绘菜单条目：筛选项（分类 / 已归档）与关联待办。
 *
 * 只算条目、不碰 DOM——真正弹菜单的是 ./render 的 openNoteMenu，本节返回的是纯数据。
 * 分类与待办都从当前清单现算：没有独立的分类表，待办也不在笔记域里存副本。
 * @module dsh-pet/src/shared/note/panel-menu
 */
import type { NoteMenuEntry } from './render.ts';
import type { NoteListQuery } from './format.ts';
import type { NoteItem } from './types.ts';
import type { TodoItem } from '../todo/types.ts';
/**
 * 筛选项：全部 + 每个分类 + （有归档时才出现的）已归档。
 *
 * 分类与「已归档」互斥：选中任一都清掉另一侧，两个视图不会同时生效。
 *
 * @param notes - 全量清单（未筛选）。
 * @param query - 当前条件，用来标出选中项。
 * @param apply - 选中后写回条件；调用方负责重画。
 * @returns 菜单项（含至少一个分隔条，位置在归档项之前）。
 */
export declare function filterEntriesOf(notes: readonly NoteItem[], query: NoteListQuery, apply: (next: NoteListQuery) => void): NoteMenuEntry[];
/**
 * 关联待办菜单：只列未完成的待办 + 已关联的那条（已完成但还被挂着，得能看见才能解除）。
 *
 * @param todos - 待办清单。
 * @param current - 当前笔记关联的待办 id。
 * @param apply - 选中后建立 / 解除关联；null = 解除。
 * @returns 菜单项，「不关联」恒为第一项。
 */
export declare function todoLinkEntriesOf(todos: readonly TodoItem[], current: string | null, apply: (todoId: string | null) => void): NoteMenuEntry[];
