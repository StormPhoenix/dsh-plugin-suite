/**
 * 内置长期记忆实现：把本机 PowerContext 服务接到 {@link ChatMemoryProvider} 契约上。
 *
 * 召回：探到 scope → 可选地把这句话连同最近两轮改写成检索查询 → 并行检索主题记忆与原子记忆 → 分层拼成证据块前插到 userText。
 * 每步失败只放弃这一步：探测与检索失败整轮不介入，改写失败退回原句，任何情况都不阻塞对话。
 * 两层都要查：主题记忆是服务端把多轮对话沉淀成的摘要（「姐姐会缝扣子」这类关系事实只在这里），
 * 原子记忆是逐条偏好与事实（「红烧肉放两颗冰糖」这类细节只在这里），少查一层就会答不出其中一类。
 * 配置只经装配层注入的 getter 读，本模块不碰文件、不持有进程级状态（scope 缓存闭在实例里）。
 * @module dsh-pet/src/host/memory/powercontext
 */
import { type ChatMemoryProvider, type ChatTurn } from '../chat-memory-provider.ts';
/** 一次改写的输入。 */
export interface RewriteInput {
    /** 用户这一句话。 */
    readonly userText: string;
    /** 最近 {@link REWRITE_HISTORY_ROUNDS} 轮的原文（按时间正序）；没有历史时为空。 */
    readonly history: readonly ChatTurn[];
}
/** 装配层注入的依赖：配置读取与可选的查询改写。 */
export interface PowerContextDeps {
    /** 服务根地址；空串 = 没配，整轮不介入。 */
    readonly endpoint: () => string;
    /** Bearer 令牌；空串 = 不带鉴权头（服务端没开认证时）。只驻内存，禁止进日志。 */
    readonly token: () => string;
    /** 把这句话连同最近两轮改写成检索查询；缺省或返回 undefined 时用原句。 */
    readonly rewrite?: (input: RewriteInput) => Promise<string | undefined>;
}
/**
 * 造 PowerContext 记忆实现。
 *
 * @param deps - 地址与令牌的读取口，外加可选的查询改写。
 * @returns 注册表认得的内置实现。
 */
export declare function createPowerContextMemory(deps: PowerContextDeps): ChatMemoryProvider;
/**
 * 确保内置 PowerContext 实现在注册表里；重复调用无副作用（多次装配、热重载都会经过这里）。
 *
 * 已经注册过时直接返回，不去覆盖同 id 的另一份。
 *
 * @param deps - 地址与令牌的读取口，外加可选的查询改写。
 */
export declare function ensurePowerContextMemory(deps: PowerContextDeps): void;
