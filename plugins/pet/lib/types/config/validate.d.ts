/** physics 段校验：gravity ≥ 0（0 = 无重力，合法）、restitution ∈ [0,1]、groundFriction ≥ 0（均为有限数字）、
 *  ceilingBounce / petCollision 为布尔、throwPower > 0（有限数字）。
 *  hapticEnabled / tiltGravity / shakeThrow / dragSpring / impactAnimEnabled / flightTilt 为可选布尔
 *  （旧配置没有这几个键）。 */
export declare function physicsValid(value: unknown): boolean;
/** font 段校验：family ∈ 预设白名单、size 为区间内的有限数字、followPet 为布尔。
 *  与 physics 同口径：整段校验——任一子键缺失/非法即整段非法（告警 + 取默认），
 *  不做「缺子键逐个补默认」；对象字段一律整段替换。 */
export declare function fontValid(value: unknown): boolean;
/** 长期记忆段校验：provider 非空、powercontext 三项齐全且合法。
 *  与 font 同口径：整段校验——provider 缺失或任一子键非法即整段非法（告警 + 取默认），不逐子键补默认。
 *  provider 只判形态（存在性由运行时解析时判），endpoint 只判协议前缀（能不能连上是运行时的事）。 */
export declare function memoryValid(value: unknown): boolean;
/** whisperModel / chatModel 段校验：{ provider, model } 两个字符串，
 *  要么都留空（= 跟随当前对话的模型）要么都非空——只填一半会拼出「用 A 家的模型名去问 B 家」
 *  这种必然失败的组合，按非法处理（告警 + 取默认）。 */
export declare function modelSelectionValid(value: unknown): boolean;
/** 顶层标量字段的合法性（非法与缺失同处理：取默认值 + 告警） */
export declare function topFieldValid(key: string, value: unknown): boolean;
