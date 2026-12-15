/**
 * 笔记编辑器的 Markdown 工具条：把「当前文本 + 选区」变换成「新文本 + 新选区」。
 *
 * 全部是纯函数，不碰 DOM、不读 textarea：调用方只在变换后把结果写回控件并恢复选区。
 * 这样做的代价是调用方要负责「写回」与「聚焦」，换来的是这些边界（空选区、跨行、连续点两次要能取消）
 * 可以逐条单测，不必造一个假的 textarea。
 *
 * 选区用半开区间 `[start, end)`，与 `HTMLTextAreaElement.selectionStart/End` 一致。
 * @module dsh-pet/src/shared/note/toolbar
 */
/** 一次变换的输入与输出：文本 + 半开选区。 */
export interface TextSelection {
    text: string;
    start: number;
    end: number;
}
/** 工具条上的 7 个动作。 */
export type MarkdownAction = 'bold' | 'italic' | 'heading' | 'list' | 'quote' | 'code' | 'link';
/** 按钮顺序与文案：面板照这个顺序渲染，测试照这个顺序断言。 */
export declare const MARKDOWN_BUTTONS: readonly {
    action: MarkdownAction;
    label: string;
}[];
/**
 * 执行一次工具条动作。
 *
 * @param action - 要执行的动作。
 * @param current - 当前文本与选区（越界会被夹紧）。
 * @returns 变换后的文本与选区。
 */
export declare function applyMarkdownAction(action: MarkdownAction, current: TextSelection): TextSelection;
