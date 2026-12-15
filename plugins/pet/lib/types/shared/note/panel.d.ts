/** 面板挂载参数。 */
export interface NotePanelOptions {
    /** 笔记接口基址；桌面端可传绝对地址，缺省走同源前缀。 */
    baseUrl?: string;
    /** 待办接口基址：只用来取标题做展示与「关联待办」菜单。 */
    todosUrl?: string;
    /** 点面板外面时调用；显隐由槽位决定，面板不自己收。 */
    onClose?: () => void;
    /** 这次按下的落点是否该让面板留着；两端各判各的命中层。 */
    keepOpenOn?: (target: EventTarget | null) => boolean;
    /** 点笔记里的「关联待办」时回调：把槽位切回待办面板。 */
    onOpenTodo?: (todoId: string) => void;
    /** 尺寸档位（0.85 = 紧凑 / 1 = 标准 / 1.25 = 宽松）；只改面板宽高，不改字号。 */
    scale?: number;
}
/** 面板句柄。 */
export interface NotePanel {
    /** 面板根元素；调用方负责塞进自己的容器。 */
    el: HTMLElement;
    /** 直接打开某一篇（从待办面板点「📝 N」跳过来时用）。 */
    showNote: (noteId: string) => void;
    /** 打开某条待办名下的笔记：取它的第一篇（待办侧只有篇数，没有具体是哪篇）。 */
    showNotesForTodo: (todoId: string) => void;
    /** 关闭并清理（幂等）。 */
    dispose: () => void;
}
/**
 * 建一个笔记面板并开始取数。
 *
 * @param options - 接口基址、关闭回调与跳转回调。
 * @returns 面板根元素、跳转方法与清理函数。
 */
export declare function createNotePanel(options?: NotePanelOptions): NotePanel;
