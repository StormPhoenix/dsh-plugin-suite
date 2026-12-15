/**
 * 笔记的自动保存：防抖合并 + 串行提交 + 失败留待重试。
 *
 * 面板只管「改了什么」，什么时候发、按什么顺序发都由这里决定：两个补丁乱序到达会互相覆盖，
 * 所以全部提交串在一条 promise 链上。失败的那笔并回队列，下一次输入或 flush 会带着它重发。
 * 不碰 DOM、不读面板状态：目标 id 每次现取——保存期间用户可能已经切到别的笔记。
 * @module dsh-pet/src/shared/note/panel-save
 */
import type { NotePatchInput, NoteResult } from './api.ts';
import type { NoteItem } from './types.ts';
/** 面板对保存器的要求。 */
export interface NoteSaverOptions {
    /** 当前选中的笔记 id；null = 没有选中，排进来的补丁直接丢弃。 */
    target: () => string | null;
    /** 真正发出一次补丁。 */
    send: (id: string, patch: NotePatchInput) => Promise<NoteResult<NoteItem>>;
    /** 提交成功：服务端返回的那篇（updatedAt 与归一字段都以它为准）。 */
    onSaved: (note: NoteItem) => void;
    /** 提交失败：文案。待提交字段已经并回队列，下一次输入会重试。 */
    onError: (message: string) => void;
    /** 面板已卸载：不再提交、不再回调。 */
    disposed: () => boolean;
}
/** 保存器对外的面。 */
export interface NoteSaver {
    /** 合并一笔待提交字段并重置防抖计时。 */
    schedule(patch: NotePatchInput): void;
    /** 立刻提交（失焦、切视图、关面板前调用）。 */
    flush(): Promise<void>;
    /** 丢掉计时器与待提交字段：删除笔记时用，那笔改动已经没有落点。 */
    discard(): void;
    /** 取出并清空待提交字段：卸载时直接发一次，不再走队列。 */
    take(): {
        id: string;
        patch: NotePatchInput;
    } | null;
}
/**
 * 造一个保存器。
 *
 * @param options - 目标 id、发送实现与两个回调。
 * @returns 排期 / 落盘 / 丢弃 / 取出的四个入口。
 */
export declare function createNoteSaver(options: NoteSaverOptions): NoteSaver;
