/** 倾斜驱动：一个宠物一个实例。 */
export interface TiltDriver {
    /**
     * 飞行每帧更新姿态。
     *
     * @param vx - 水平速度（px/s）。
     * @param vy - 竖直速度（px/s）。
     * @param resting - 是否已静止（贴在面上、不再移动）；真时改为朝站直角收。
     */
    follow(vx: number, vy: number, resting?: boolean): void;
    /** 落定：开始平滑回正，归零后停帧；已在回正中或已停在站直角时无副作用。 */
    rest(): void;
    /** 当前角度（°），供挤压与换源拼 transform。 */
    deg(): number;
    /** 重写一次当前角度：换源后视频元素与朝向都变了。 */
    refresh(): void;
}
/**
 * 造倾斜驱动。
 *
 * @param o - 取值函数：`el` 给前台视频；`facing` 给朝向；`suspended` 为真时不写样式（挤压正在逐帧写同一属性）；
 *   `upright` 给「站直」的角度（缺省 0，体感下由重力方向决定）；`enabled` 为假时姿态恒为直立。
 * @returns 可反复调用的驱动。
 */
export declare function createTiltDriver(o: {
    el: () => HTMLVideoElement | null;
    facing: () => 'left' | 'right';
    suspended?: () => boolean;
    upright?: () => number;
    enabled?: () => boolean;
}): TiltDriver;
