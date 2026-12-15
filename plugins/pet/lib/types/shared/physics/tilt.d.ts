/**
 * 头朝速度向量的身体角度（°）：直立 = 0，顺时针为正。
 *
 * 严格姿态——不加角度上限、不按速度大小缩放，所以只由方向决定，快抛慢抛角度相同。
 * 屏幕坐标 y 向下、宠物直立时头朝 -90°，故方向角补 90° 才是身体转角。
 *
 * @param vx - 水平速度（px/s）。
 * @param vy - 竖直速度（px/s）。
 * @returns 落在 (-180, 180] 的角度；速度恰为零时方向不存在，返回 0。
 */
export declare const flightTiltDeg: (vx: number, vy: number) => number;
/**
 * 站直的角度（°）：头朝重力反方向。
 *
 * 屏幕竖着拿时重力向下、结果是 0°；手机横过来重力偏到一侧，「站直」跟着转——
 * 体感模式（{@link ../types.ts} 的 `tiltGravity`）下回正要对的是它，不是屏幕竖直。
 *
 * @param gx - 重力的水平分量（px/s²）。
 * @param gy - 重力的竖直分量（px/s²，屏幕 y 向下为正）。
 * @returns 落在 (-180, 180] 的角度；重力为零（无重力场景）时按屏幕竖直取 0°。
 */
export declare const uprightTiltDeg: (gx: number, gy: number) => number;
/**
 * 回正用的指数平滑：把当前角度推向目标，供落定后从飞行姿态回到直立。
 *
 * 只用于回正——飞行段若也过它，头就滞后于速度向量，与「严格等于速度方向」冲突。
 *
 * @param current - 当前角度（°）。
 * @param target - 目标角度（°）。
 * @param dt - 帧间隔（s）。
 * @returns 下一步角度；贴到目标时直接返回目标，避免浮点尾巴拖住回正帧。
 */
export declare const easeTiltDeg: (current: number, target: number, dt: number) => number;
/**
 * 宠物视频的 transform 拼装：倾斜 → 朝向 → 压扁。
 *
 * rotate 必须写在最前：CSS 从右往左施加，写在最前才是最后施加，倾斜落在屏幕空间，
 * 不会被镜像翻成反方向。倾斜为 0 时与只写镜像的旧输出逐字一致。
 *
 * 支点一律用元素中心的默认值，不碰 transform-origin：支点若在飞行中途改到脚底，
 * 歪着的身体会整块翻到脚底下方（越出下边界），切回来的那一帧又跳上去。压扁要的
 * 「脚底不动」改由 translateY 按比例补偿，视觉等价而支点恒定。
 *
 * @param opts - 朝向、倾斜角与可选纵向缩放；`scaleY` 传了才写，传 1 也写（挤压首帧要用）。
 * @returns 可直接赋给 `style.transform` 的字符串；全为默认时是空串。
 */
export declare const petTransform: (opts: {
    facing: "left" | "right";
    tiltDeg?: number;
    scaleY?: number;
}) => string;
