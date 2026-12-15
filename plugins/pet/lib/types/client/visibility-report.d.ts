/** 心跳间隔（ms）：宿主可见性有效期 60s 是它的 3 倍，改这里必须同步看 host/page-visibility。 */
export declare const VISIBILITY_HEARTBEAT_MS = 20000;
/** 触发一次判定的可见性事件。 */
export type VisibilityEvent = 'load' | 'visibility' | 'pagehide' | 'pageshow' | 'resume' | 'freeze';
/** 一次事件该做什么。 */
export interface VisibilityAction {
    /** 这次要上报的值。 */
    readonly visible: boolean;
    /** 心跳动作：起表（可见）或停表（不可见）。 */
    readonly heartbeat: 'start' | 'stop';
}
/** 一次上报的请求形状。 */
export interface VisibilityReportRequest {
    readonly url: string;
    readonly body: {
        readonly visible: boolean;
    };
}
/**
 * 拼上报请求。
 *
 * @param visible - 页面此刻是否被看见。
 * @returns 可直接交给 `postAction` 的地址与请求体；不带 pet / surface，这是页面级的。
 */
export declare function visibilityReportRequest(visible: boolean): VisibilityReportRequest;
/**
 * 事件 → 上报值与心跳动作。
 *
 * `pagehide` 与 `freeze` 一律按没人看处理：这两条路径可能来不及送达，报丢了也有宿主 TTL 兜底。
 *
 * @param event - 触发判定的事件。
 * @param hidden - 此刻 `document.visibilityState === 'hidden'`。
 * @returns 要上报的可见值，以及心跳该起还是停。
 */
export declare function visibilityAction(event: VisibilityEvent, hidden: boolean): VisibilityAction;
/**
 * 启动上报：加监听、按事件起停心跳，第一次按当前状态报一次。
 *
 * @returns 清理函数（摘监听、停心跳）；插件卸载时由 `ctx.effect` 调用。
 */
export declare function initVisibilityReport(): () => void;
