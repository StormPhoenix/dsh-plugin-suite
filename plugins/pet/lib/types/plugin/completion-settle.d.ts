/** 完成态判定器的依赖。 */
export type CompletionSettleDeps = {
    /** 这条会话是否还有在跑的活；查询失败按无活处理，由实现方保证不抛错。 */
    hasRunningWork: (sessionId: string) => Promise<boolean>;
    /** 延迟；默认与通知活动门一致。 */
    delayMs?: number;
};
/** 完成态判定器。 */
export type CompletionSettle = {
    /**
     * 本回合完成：作废旧代际并挂一次判定；同会话后到覆盖先到。
     *
     * @param sessionId - 会话标识。
     * @param commit - 确认空闲后执行；有活或期间来了新事件都不会调用。
     */
    schedule: (sessionId: string, commit: () => void) => void;
    /** 任一后续事件：作废该会话待判定的结果并清掉定时器。 */
    invalidate: (sessionId: string) => void;
    /** 会话结束（中止等）：清掉定时器与代际，不执行任何判定。 */
    forget: (sessionId: string) => void;
    /** 卸载：清掉全部定时器；之后 `schedule` 不再生效。 */
    dispose: () => void;
};
/**
 * 造一个完成态判定器。
 *
 * @param deps - 活动判据与延迟。
 * @returns 判定器；`dispose` 后不可复用。
 */
export declare function createCompletionSettle(deps: CompletionSettleDeps): CompletionSettle;
