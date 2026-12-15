/**
 * 桌面窗口唤起：`POST /reveal`，点系统通知、右键「打开软件」、点工作状态气泡都调它。
 *
 * 语义是「把宿主主窗口叫回前台」而不是「把某个窗口句柄置顶」：为什么不自己调窗口 API、
 * 唤起协议名为什么要可配，见 ../reveal.ts 的模块头。
 *
 * 非桌面宿主（`dsh web` / 独立模式）回 `revealed:false, reason:"not-desktop"`，spawn 失败回
 * `reason:"spawn-failed"`；两者都是 200——这是结论不是协议错误（与 `/pet-display` 的动作端点口径一致）。
 * @module dsh-pet/src/host/routes/reveal
 */
import type { PetRouteDeps, RouteInput } from './types.ts';
import type { RouteResult } from '../http.ts';
/** 桌面窗口唤起领域：未命中返回 undefined，命中返回应答。 */
export declare function handleRevealRoutes(deps: PetRouteDeps, input: RouteInput): Promise<RouteResult | undefined>;
