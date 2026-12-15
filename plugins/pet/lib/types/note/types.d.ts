/**
 * 笔记的落盘形状与字段校验：宿主侧读写笔记时唯一的一份口径。
 *
 * 不做 IO、不读时钟：由 ./store 决定何时落盘。
 * 与 shared/note/types 的 wire 字段同名；宿主不 import 共享层（DSH 单文件加载约束）。
 *
 * 与 ../todo/types 的一处刻意差别：这里按字段回落，不整条丢弃。
 * 手改坏一个标题不该连 100 KB 正文一起丢——笔记的单条价值远大于一条待办，
 * 只有 id 不合法才整条丢弃（那时无法定位，也无法与磁盘上其它记录区分）。
 * @module dsh-pet/src/host/note/types
 */
/** 单条笔记：磁盘与 HTTP 响应共用。 */
export interface NoteRecord {
    /** 实例内唯一；只含 `[A-Za-z0-9_-]`，会出现在 URL 路径里。 */
    id: string;
    /** 标题：已 trim，1–160 个码点；空标题在写入前就回落到默认文案，因此磁盘上不会出现空串。 */
    title: string;
    /** 正文（Markdown 源码）：原样保存不 trim，最多 100 000 个码点。 */
    body: string;
    /** 单层自由文本分类；null = 未分类。 */
    category: string | null;
    /** 置顶：只影响展示排序，不影响筛选。 */
    isPinned: boolean;
    /** 归档：互斥视图开关，不是回收站——清空已归档是物理删除。 */
    isArchived: boolean;
    /** 关联的待办 id；null = 未关联。一条待办可被多条笔记关联，一篇笔记最多关联一条待办。 */
    todoId: string | null;
    createdAt: number;
    updatedAt: number;
}
/** 笔记文件版本：形状变更时递增，读取侧据此决定要不要迁移。 */
export declare const NOTE_FILE_VERSION = 1;
/** 标题上限（码点数）：容纳一句完整的笔记名，又不至于把列表行撑爆。 */
export declare const NOTE_TITLE_MAX = 160;
/** 正文上限（码点数）：比待办的 200 宽松得多，但仍受「整文件重写」的成本约束。 */
export declare const NOTE_BODY_MAX = 100000;
/** 分类上限（码点数）：足够写清一个主题词，不鼓励写成句子。 */
export declare const NOTE_CATEGORY_MAX = 40;
/**
 * 笔记请求体上限（字节）。
 *
 * 比待办的 16 KiB 大得多（正文可达 10 万码点，中文按 3 字节算约 300 KB），
 * 但仍远小于宿主全局 {@link ../../http.ts} 的 10 MiB——不为了笔记放宽全局上限。
 */
export declare const NOTE_BODY_MAX_BYTES: number;
/** 空标题的回落文案：与 wudao-notes 一致，新建后标题栏留空就是这个。 */
export declare const DEFAULT_NOTE_TITLE = "\u672A\u547D\u540D\u7B14\u8BB0";
/** 落盘文件的根。 */
export interface NoteFile {
    version: number;
    notes: NoteRecord[];
}
/** 分类的校验结论：ok=false 表示显式给了非法值，调用方回 bad-request。 */
export type CategoryParse = {
    ok: true;
    value: string | null;
} | {
    ok: false;
};
/** 关联待办的校验结论：只校验类型，存在性由调用方拿 todos 核对。 */
export type TodoIdParse = {
    ok: true;
    value: string | null;
} | {
    ok: false;
};
/**
 * 校验并归一化标题。
 *
 * 空串与纯空白都回落到 {@link DEFAULT_NOTE_TITLE}：磁盘上不保存空标题，
 * 列表行与关联区因此不需要再处理「有笔记但没名字」的第三种状态。
 *
 * @param raw - 请求体或磁盘里的原值。
 * @returns 归一化后的标题；非字符串或超过 {@link NOTE_TITLE_MAX} 个码点时返回 null。
 */
export declare function normalizeNoteTitle(raw: unknown): string | null;
/**
 * 校验正文。
 *
 * 不 trim：Markdown 的前导空行与缩进是有意义的内容。
 *
 * @param raw - 请求体或磁盘里的原值。
 * @returns 正文；非字符串或超过 {@link NOTE_BODY_MAX} 个码点时返回 null。
 */
export declare function normalizeNoteBody(raw: unknown): string | null;
/**
 * 校验并归一化分类。
 *
 * `null` / 缺省 / 空串 / 纯空白都归成 `null`（未分类），不保存空字符串——
 * 空串与 null 混用会让「按分类筛选」多出一个人看不见的空分组。
 *
 * @param raw - 请求体或磁盘里的原值。
 * @returns 归一化后的分类或 `ok: false`。
 */
export declare function normalizeNoteCategory(raw: unknown): CategoryParse;
/**
 * 校验关联待办 id。
 *
 * `null` / 缺省 / 空串都表示「解除关联」；只校验类型与形状，指向的待办是否存在由调用方核对。
 *
 * @param raw - 请求体或磁盘里的原值。
 * @returns 归一化后的 id 或 `ok: false`。
 */
export declare function normalizeNoteTodoId(raw: unknown): TodoIdParse;
/**
 * 读一条记录。
 *
 * 只有 id 不合法时返回 null（无法定位）；其余字段各自回落，理由见模块头。
 *
 * @param raw - 磁盘里的单条原值。
 * @returns 已校验的记录，或 null。
 */
export declare function parseNoteRecord(raw: unknown): NoteRecord | null;
/**
 * 读整个文件：根不是对象、`notes` 不是数组都按空清单处理；重复 id 只留第一条。
 *
 * @param raw - `JSON.parse` 的结果。
 * @returns 已校验的记录列表（保持文件顺序，排序交给调用方）。
 * @throws {Error} 文件版本高于 {@link NOTE_FILE_VERSION} 时：形状可能已变，不按旧口径猜字段。
 */
export declare function parseNoteFile(raw: unknown): NoteRecord[];
/** 复制一条记录：消费端拿到的是副本，改它不会污染缓存。 */
export declare function cloneNote(note: NoteRecord): NoteRecord;
/**
 * 展示顺序：置顶在前，其余按最近修改倒序；修改时刻相同再按创建时刻倒序。
 *
 * 时间戳是 epoch 毫秒数字，直接比大小，不依赖字符串字典序。
 * 与 shared/note/format 的 sortForDisplay 是同一条规则的两份实现（宿主不 import 共享层），
 * 改其中一侧必须同步另一侧，否则列表顺序会随「哪一端画的」而变。
 *
 * @param list - 任意顺序的记录。
 * @returns 排好序的新数组，不改原数组。
 */
export declare function sortNotes(list: readonly NoteRecord[]): NoteRecord[];
