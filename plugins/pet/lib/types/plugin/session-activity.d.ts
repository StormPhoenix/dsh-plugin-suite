import type { HostContext } from './context.ts';
/** 完成事件后延迟查活动的时长；两条链路共用，避免同一回合在不同时刻得到相反结论。 */
export declare const ACTIVITY_GATE_DELAY_MS = 1500;
/**
 * 这条会话是否还有在跑的活。
 *
 * @param ctx - 宿主上下文；没有 `waterfall` 的伪 ctx 视为判据不可用。
 * @param sessionId - 会话标识。
 * @returns 存在阻塞活动为 `true`；判据不可用或查询失败为 `false`（放行）。
 */
export declare function hasRunningWork(ctx: HostContext, sessionId: string): Promise<boolean>;
