/**
 * 系统通知：DSH 事件帧 → toast 文案的映射，只随浏览器半侧走。
 * 帧由宿主半侧监听 DSH 宿主事件生成（见 host/notify-events.ts），浏览器轮询 /notify 的增量队列消费本映射。
 * 桌面模式是宠物本体，不重复实现通知（宠物不等于通知，「两端一致」只约束宠物行为）。
 * 文案规则：标题优先会话名（超 30 字截断），取不到回落事件名（完成回落应用名）；
 * 正文去 Markdown、压成一行、最多 80 字；完成只留第一句，审批/提问以「需要批准：」「待回答：」开头。
 * 纯函数无副作用：帧形状不匹配或不认识的类型一律返回 null，不弹也不报错。
 * @module dsh-pet/src/shared/notify
 */
/** 通知图标文件名（不含扩展名）；浏览器半侧拼完整 URL：/dsh-pet-7340/pic/<name>.png。 */
export declare const NOTIFY_ICONS: {
    readonly done: "notify-done";
    readonly error: "notify-error";
    readonly truncated: "notify-truncated";
    readonly approval: "notify-approval";
    readonly question: "notify-question";
    readonly test: "notify-test";
};
/** 正文长度上限（码点，含省略号）；系统横幅只给一行注意力。 */
export declare const MAX_BODY = 80;
/** 压平后按码点截到 {@link MAX_BODY}；省略号占最后一个字符，英文不劈单词。 */
export declare function clip(text: string): string;
/** 通知帧：宿主半侧转发过来的一条 DSH 事件。 */
export interface NotifyFrame {
    type: string;
    /** 发出这条通知的会话 id；点击通知时据此跳到那条会话。
     *  没有会话位置的事件（host/agent-error）不带这个字段，消费端把缺失当成「只叫窗口」。 */
    sessionId?: string;
    [key: string]: unknown;
}
/**
 * 帧 → toast 文案；不认识的类型或 turn/end 的非弹分支（aborted 等）返回 null。
 *
 * @param frame - 宿主半侧转发的通知帧。
 * @param sessionTitle - 这条帧所属会话的显示名；有它时标题就是会话名，用户同时开着多个会话也能认出是哪一条。
 *   取不到就传 undefined，标题回落事件名（完成回落 DeepSeek Harness），不影响弹窗。
 */
export declare function frameToToast(frame: NotifyFrame, sessionTitle?: string): {
    title: string;
    body: string;
    icon: string;
} | null;
