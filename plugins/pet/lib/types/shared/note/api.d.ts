import { type NoteItem } from './types.ts';
/** 笔记接口的基址（与宿主路由同一前缀）。 */
export declare const NOTES_PATH: string;
/** 一次调用的结论：成功带解析后的值，失败带一句能直接展示的中文原因。 */
export type NoteResult<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
    message: string;
};
/** 新建时可以给的字段：全部可选，缺省由宿主填默认值。 */
export interface NoteDraft {
    title?: string;
    body?: string;
    category?: string | null;
    todoId?: string | null;
    isPinned?: boolean;
}
/** 修改时可以给的字段：没出现的键保持不变，`null` 表示清空。 */
export interface NotePatchInput {
    title?: string;
    body?: string;
    category?: string | null;
    isPinned?: boolean;
    isArchived?: boolean;
    todoId?: string | null;
}
/** 读整张清单。 */
export declare function loadNotes(baseUrl?: string): Promise<NoteResult<NoteItem[]>>;
/** 新建一篇；`draft` 缺省就是「未命名笔记 + 空正文」。 */
export declare function addNote(draft?: NoteDraft, baseUrl?: string): Promise<NoteResult<NoteItem>>;
/** 修改一篇：只传要改的字段。 */
export declare function patchNote(id: string, patch: NotePatchInput, baseUrl?: string): Promise<NoteResult<NoteItem>>;
/** 删除一篇；返回删掉的条数（0 = 本来就没有）。 */
export declare function removeNote(id: string, baseUrl?: string): Promise<NoteResult<number>>;
