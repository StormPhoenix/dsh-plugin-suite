import type * as ReactNS from 'react';
import type { jsx } from 'react/jsx-runtime';
/** 注入的 react 能力。 */
export interface NoteBubbleRuntime {
    /** 创建元素。 */
    h: typeof jsx;
    /** 引用。 */
    useRef: <T>(initial: T) => ReactNS.MutableRefObject<T>;
    /** 副作用；面板挂载一次，卸载时 dispose。 */
    useEffect: (effect: ReactNS.EffectCallback, deps?: ReactNS.DependencyList) => void;
}
/** 面板气泡的 props。 */
export interface NoteBubbleProps {
    /** 是否显示；槽位为 `note` 时为真。 */
    on: boolean;
    /** 点面板关闭按钮时回调，由槽位收起。 */
    onClose: () => void;
    /** 要直接打开的那一篇；null = 停在列表。 */
    noteId: string | null;
    /** 要按待办打开时给待办 id：面板取它名下的第一篇（待办侧只有篇数，没有具体是哪篇）。 */
    todoId?: string | null;
    /** 点笔记里的「关联待办」时回调，由槽位切回待办面板。 */
    onOpenTodo?: (todoId: string) => void;
    /** 面板整体缩放倍率（配置项）；缺省 1。 */
    scale?: number;
}
/**
 * 制造笔记面板气泡组件（工厂）。
 *
 * @param rt - 注入的 react 能力。
 * @returns 笔记面板的气泡组件。
 */
export declare function makeNoteBubble(rt: NoteBubbleRuntime): ({ on, onClose, noteId, todoId, onOpenTodo, scale }: NoteBubbleProps) => ReactNS.ReactElement<any, string | ReactNS.JSXElementConstructor<any>>;
