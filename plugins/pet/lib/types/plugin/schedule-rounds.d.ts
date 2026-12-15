/**
 * 自动化轮次判定：本轮首条用户消息是否由定时任务投递。
 *
 * 每个事件监听方各持一个实例：两者的清理时机互不依赖，共享会引入注册顺序耦合。
 * @module dsh-pet/src/host/plugin/schedule-rounds
 */
/** 自动化轮判定器。 */
export type ScheduleRounds = {
    /**
     * 观察一条会话事件。
     *
     * @param sessionId - 会话标识。
     * @param event - `session/event`；只读 type 与本轮首条 user/message 的 source.kind。
     * @returns 该会话此刻是否处于定时任务投递开启的轮次。
     */
    observe: (sessionId: string, event: unknown) => boolean;
};
/**
 * 造一个自动化轮判定器。
 *
 * @param isEnabled - 全局开关；每次判定投递消息时读取，关闭时不影响任何轮次。
 * @returns 判定器；`turn/end` 返回结果后自行清掉该会话的状态。
 */
export declare function createScheduleRounds(isEnabled: () => boolean): ScheduleRounds;
