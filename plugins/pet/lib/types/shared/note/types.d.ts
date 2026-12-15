/**
 * 笔记的 wire 形状与解析：面板只消费宿主 `/notes` 返回的数据。
 *
 * 不做取数与渲染；字段口径与 host/note/types 同名（宿主不 import 共享层，两份各自维护）。
 * 排序不在这里——展示顺序归 ./format 的 sortForDisplay（它是「怎么排给人看」，与「怎么读响应」两件事）。
 * 坏条目逐条跳过而不是让整张清单渲染失败：一条脏数据不该让面板白屏。
 * @module dsh-pet/src/shared/note/types
 */
/** 一篇笔记（面板展示所需的最小字段）。 */
export interface NoteItem {
    /** 宿主生成的实例内标识；PATCH / DELETE 的路径段。 */
    id: string;
    /** 标题：宿主保证非空（空输入会回落「未命名笔记」）。 */
    title: string;
    /** 正文（Markdown 源码，原样保存不 trim）。 */
    body: string;
    /** 单层自由文本分类；null = 未分类。 */
    category: string | null;
    /** 置顶：只影响排序。 */
    isPinned: boolean;
    /** 归档：互斥视图开关。 */
    isArchived: boolean;
    /** 关联的待办 id；null = 未关联。 */
    todoId: string | null;
    createdAt: number;
    updatedAt: number;
}
/**
 * 收窄一篇笔记。
 *
 * @param raw - 响应体里的单条。
 * @returns 合法时返回记录；id / 标题 / 正文缺失或类型不对时返回 null。
 */
export declare function parseNoteItem(raw: unknown): NoteItem | null;
/**
 * 收窄整张清单：不是数组按空清单处理，坏条目逐条跳过。
 *
 * @param raw - 响应体里的 `notes` 字段。
 * @returns 已校验的清单（保持原顺序）。
 */
export declare function parseNoteList(raw: unknown): NoteItem[];
