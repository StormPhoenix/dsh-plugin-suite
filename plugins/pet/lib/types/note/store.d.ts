import { type NoteRecord } from './types.ts';
import type { LoggerLike } from '../log-file.ts';
/** 笔记文件名：落在插件用户数据目录下；宿主建库与设置页展示路径共用这一份。 */
export declare const NOTE_FILE_NAME = "notes.json";
/**
 * 一次更新的字段：没出现的键保持不变。
 *
 * `category` 与 `todoId` 显式传 `null` 表示清空，与「没传」区分开。
 */
export interface NotePatch {
    title?: string;
    body?: string;
    category?: string | null;
    isPinned?: boolean;
    isArchived?: boolean;
    todoId?: string | null;
}
/** 构造入参。 */
export interface NoteStoreOptions {
    /** 笔记文件绝对路径（父目录不存在时自动创建）。 */
    file: string;
    /** 读取与写盘失败的告警出口。 */
    log: LoggerLike;
    /** 时间源；测试注入固定时钟。 */
    now?: () => number;
}
export declare class NoteStore {
    private readonly file;
    private readonly log;
    private readonly now;
    /** 串行队列：所有读写排队，避免读改写交错。 */
    private queue;
    /** 磁盘内容的进程内副本；null = 还没读过。 */
    private cached;
    /** 同一毫秒内建多条时的序号。 */
    private seq;
    constructor(options: NoteStoreOptions);
    /** 全部笔记（排序后的副本）。 */
    list(): Promise<NoteRecord[]>;
    /**
     * 每条待办挂了几篇笔记。
     *
     * `/todos` 用它给清单补 `noteCount`；没被任何笔记关联的待办不出现在结果里。
     *
     * @returns 待办 id → 笔记篇数。
     */
    countsByTodo(): Promise<Record<string, number>>;
    /**
     * 新建一条。
     *
     * id 由时间戳 + 进程内序号生成：重启后时间戳不同，旧 id 不会撞。
     *
     * @param input - 已校验并归一化的字段（空标题已在路由层换成默认文案）。
     * @returns 落盘成功后的记录副本。
     */
    create(input: {
        title: string;
        body: string;
        category: string | null;
        todoId: string | null;
        isPinned: boolean;
    }): Promise<NoteRecord>;
    /**
     * 更新一条。
     *
     * 只有真正写进来的字段会被改；`updatedAt` 一律推进（它是排序依据，也是「最近动过」的唯一信号）。
     *
     * @returns 更新后的记录；id 不存在返回 null。
     */
    update(id: string, patch: NotePatch): Promise<NoteRecord | null>;
    /**
     * 删除一条。
     *
     * @returns 删掉的条数；0 表示本来就没有（幂等，不当成错误）。
     */
    remove(id: string): Promise<number>;
    /**
     * 解除某条待办与全部笔记的关联（待办被删时调用）。
     *
     * 只清 `todoId`，**不推进 `updatedAt`**：笔记内容没变，删待办不是这篇笔记的修改，
     * 推进它会让列表顺序凭空空跳一次。没有任何笔记命中时不写盘。
     *
     * @param todoId - 被删除的待办 id。
     * @returns 受影响的笔记篇数。
     */
    detachTodo(todoId: string): Promise<number>;
    /** 队列：上一个任务结束后执行下一个；失败不影响后续任务。 */
    private run;
    private ensureLoaded;
    private readDisk;
    /**
     * 把读不懂的文件挪到旁边。
     *
     * 备份失败不再往上抛：读路径的契约是「拿不到就给空清单」，让路由去归一错误更糟。
     *
     * @param reason - 读失败的原因（进日志，不外泄）。
     */
    private quarantine;
    /** 原子写：临时文件写完再 rename，进程中途退出不会留下半个 JSON。 */
    private persist;
}
