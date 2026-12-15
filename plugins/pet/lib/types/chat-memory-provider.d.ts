/**
 * 第三方对话实现的注册表：多槽，每个 provider id 一份，互不覆盖。
 *
 * 一个实现可分别提供召回、生成、接收三个环节；缺哪个，那一步就退回核心的内置行为。
 * 插入顺序即注册顺序，目录按它输出；注销只删自己那条，迟到的注销不影响后来者。
 * 只登记与查找：不召回、不生成、不落盘（那些归 ./plugin/chat-memory）。
 * 内置实现 `native` 常驻注册表，任何时刻都解析得到。
 * @module dsh-pet/src/host/chat-memory-provider
 */
import type { ChatGenerateInput, ChatGenerateResult } from './chat.ts';
import type { MemeEntry } from './memes.ts';
import type { WeatherFacts } from './time-context.ts';
/** 内置实现的 id；第三方不能占用它。 */
export declare const NATIVE_MEMORY_ID = "native";
/** provider 没声明 `timeoutMs` 时，单次召回的缺省超时（ms）。 */
export declare const DEFAULT_MEMORY_TIMEOUT_MS = 15000;
/** 传给召回钩子的历史消息：只给对话所需的三个字段，不带图片引用与动作名。 */
export interface ChatTurn {
    readonly role: 'user' | 'assistant';
    readonly content: string;
    readonly ts: number;
}
/** 一次模型调用的完整输入；召回钩子的返回值也是这个形状。 */
export interface ChatRequest {
    readonly system: string;
    readonly history: readonly ChatTurn[];
    readonly userText: string;
}
/** 原始事实：provider 想自己拼上下文时用它，不必解析成品提示词。 */
export interface RawFacts {
    /** 人设正文（实例级优先，回落所属条目）。 */
    readonly persona: string;
    /** 当前时刻（毫秒）。 */
    readonly now: number;
    /** 城市与天气；两条取数链路都失败时缺省。 */
    readonly env?: {
        readonly region?: string;
        readonly city?: string;
        readonly weather?: WeatherFacts;
    };
    /** 节日从句，如「快要过冬至了」；无节日时缺省。 */
    readonly festival?: string;
    /** 配图候选池，已按配置的 `chatImageLimit` 截断。 */
    readonly memes: readonly MemeEntry[];
    /** 可表演的动作名。 */
    readonly actions: readonly string[];
    /** 宠物身份。 */
    readonly pet: {
        readonly id: string;
        readonly name: string;
        /** 所属种类（配置条目），如 `main`。 */
        readonly entry: string;
        /** 显示位置档，如 `both`。 */
        readonly display: string;
    };
}
/** 一次召回请求。 */
export interface RecallRequest {
    readonly petId: string;
    readonly userText: string;
    /** 核心已经拼好的一份，provider 可直接用或整份替换。 */
    readonly prepared: ChatRequest;
    readonly raw: RawFacts;
}
/** 落盘后交给 provider 的这一轮问答。 */
export interface CaptureTurn {
    readonly petId: string;
    readonly userText: string;
    readonly replyText: string;
    /** 动作名，不含素材。 */
    readonly action?: string;
    /** 配图名，不含素材。 */
    readonly image?: string;
    readonly ts: number;
}
/** 第三方长期记忆实现；注册后由注册表按 id 收录。 */
export interface ChatMemoryProvider {
    /** 小写 kebab-case，全局唯一；`native` 保留给内置实现。 */
    readonly id: string;
    /** 展示名，设置页下拉里的文字。 */
    readonly name: string;
    /** 单次召回超时（ms）；缺省 {@link DEFAULT_MEMORY_TIMEOUT_MS}。 */
    readonly timeoutMs?: number;
    /**
     * 生成前召回：返回整个请求体，`undefined` 表示本轮不介入。
     *
     * 返回值不可信，核心会校验形状；形状不对按失败处理。
     *
     * @param req - 本轮输入与原始事实。
     * @param signal - 核心在超时到点后 abort；可忽略，忽略只会白占上游连接。
     */
    recall?(req: RecallRequest, signal: AbortSignal): Promise<ChatRequest | undefined> | ChatRequest | undefined;
    /** 落盘后接收这一轮；核心不等待，抛错只记日志。 */
    capture?(turn: CaptureTurn): void | Promise<void>;
    /**
     * 接管回复生成：给了就用它，没给就用内置生成。
     *
     * 返回形状不可信，核心会校验；校验不过、抛错或超时都按生成失败处理，不回落到内置。
     *
     * @param input - 与内置生成同形的一份输入。
     * @param signal - 核心在超时到点后 abort；可忽略，忽略只会白占上游连接。
     */
    generate?(input: ChatGenerateInput, signal: AbortSignal): Promise<ChatGenerateResult> | ChatGenerateResult;
}
/** 可选实现目录；Cordis `list()` 与 `GET /memory/providers` 返回同一份。 */
export interface MemoryCatalog {
    readonly providers: ReadonlyArray<{
        readonly id: string;
        readonly name: string;
    }>;
}
/**
 * 注册一个长期记忆实现。
 *
 * @param def - 实现定义；`id` 已被占用时拒绝，不做覆盖。
 * @returns 注销函数；只在「当前仍是这一份」时才清空自己那条。
 * @throws {TypeError} 定义不合法或 `id` 已被注册时。
 */
export declare function registerChatMemoryProvider(def: ChatMemoryProvider): () => void;
/**
 * 按 id 查找实现。
 * @param id - 配置里写的 provider id；空串等价于内置实现。
 * @returns 命中时给出定义；未注册时回落内置实现（调用方据此比对 `id` 判断是否回落）。
 */
export declare function resolveChatMemoryProvider(id: string): ChatMemoryProvider;
/**
 * 当前可用的实现目录；Cordis `list()` 与 `GET /memory/providers` 共用这一份。
 * @returns 按注册顺序排列；`native` 恒在首位。
 */
export declare function listChatMemoryProviders(): MemoryCatalog;
/**
 * 清空注册并复位到只剩内置实现，供测试隔离用例。
 * @internal
 */
export declare function resetChatMemoryProviders(): void;
