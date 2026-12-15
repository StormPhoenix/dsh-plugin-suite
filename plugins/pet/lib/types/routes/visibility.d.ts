/**
 * 页面可见性上报：`POST /page-visible` 把「这个 DSH 页面是否被看见」写进宿主内存。
 *
 * 只做协议校验与一次写入；过期判定在 PageVisibilityStore，消费在宿主周期拍。
 * 不校验 pet / surface：这条上报是页面级的，与哪只宠物、哪一端被判可见无关。
 * @module dsh-pet/src/host/routes/visibility
 */
import { type RouteResult } from '../http.ts';
import type { PetRouteDeps, RouteInput } from './types.ts';
/** 页面可见性领域：未命中返回 undefined，命中返回应答。 */
export declare function handleVisibilityRoutes(deps: PetRouteDeps, input: RouteInput): Promise<RouteResult | undefined>;
