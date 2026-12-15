/** 对话弹窗的纯布局计算（桌面和网页共用，不依赖 DOM）。 */
export interface ChatAnchor {
    x: number;
    y: number;
}
export interface ChatClampRect extends ChatAnchor {
    w: number;
    h: number;
}
/** 取工作区与视口的交集，留少量内边距；异常或无交集时退回视口。 */
export declare function chatDialogBounds(clamp: ChatClampRect | null | undefined, width: number, height: number): ChatClampRect;
/** 在限制尺寸后，尽量贴近所请求的落点。 */
export declare function chatDialogPosition(bounds: ChatClampRect, anchor: ChatAnchor, width: number, height: number): ChatAnchor;
