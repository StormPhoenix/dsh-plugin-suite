import type { RouteResult } from '../http.ts';
import type { PetRouteDeps, RouteInput } from './types.ts';
/** 笔记领域：未命中返回 undefined，命中返回应答。 */
export declare function handleNoteRoutes(deps: PetRouteDeps, input: RouteInput): Promise<RouteResult | undefined>;
