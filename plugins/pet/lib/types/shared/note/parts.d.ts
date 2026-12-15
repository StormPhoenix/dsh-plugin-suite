/** 面板里需要被面板逻辑持有的元素。 */
export interface NotePanelParts {
    /** 根：面板内容的外框，节点由调用方塞进容器。 */
    root: HTMLElement;
    /** 头部标题（列表屏「笔记」/ 详情屏留空，由返回键承担导航）。 */
    headTitle: HTMLElement;
    /** 顶部计数。 */
    count: HTMLSpanElement;
    /** 右上角关闭按钮。 */
    closeButton: HTMLButtonElement;
    /** 头部右侧的「打开待办面板」按钮。放在根头部而不是详情屏头部：根头部两屏都在，
     *  详情屏再放一颗就成了并排两颗一模一样的按钮。与详情屏那颗「关联待办」的 todoButton 不是一件事。 */
    jumpTodoButton: HTMLButtonElement;
    /** 列表屏。 */
    listView: HTMLDivElement;
    /** 搜索框。 */
    search: HTMLInputElement;
    /** 筛选按钮（分类 + 已归档合一个菜单）。 */
    filterButton: HTMLButtonElement;
    /** 新建按钮。 */
    newButton: HTMLButtonElement;
    /** 清单容器。 */
    list: HTMLUListElement;
    /** 来自待办时的筛选条（整行，含清除按钮）；无筛选时隐藏。 */
    chipRow: HTMLDivElement;
    /** 筛选条里的待办标题文字。 */
    chipText: HTMLSpanElement;
    /** 筛选条的清除按钮。 */
    chipClear: HTMLButtonElement;
    /** 空态容器（含两行文案）。 */
    empty: HTMLDivElement;
    emptyTitle: HTMLDivElement;
    emptyHint: HTMLDivElement;
    /** 详情屏。 */
    detailView: HTMLDivElement;
    /** 返回列表。 */
    backButton: HTMLButtonElement;
    /** 置顶开关。 */
    pinButton: HTMLButtonElement;
    /** 归档开关。 */
    archiveButton: HTMLButtonElement;
    /** 删除（两步确认）。 */
    deleteButton: HTMLButtonElement;
    /** 阅读 / 编辑切换。 */
    editToggle: HTMLButtonElement;
    /** 标题输入框。 */
    titleInput: HTMLInputElement;
    /** 分类输入框。 */
    categoryInput: HTMLInputElement;
    /** 关联待办按钮（点开菜单选）。 */
    todoButton: HTMLButtonElement;
    /** 正文容器：编辑态放 textarea，阅读态放渲染结果。 */
    bodyBox: HTMLDivElement;
    /** 正文编辑框。 */
    textarea: HTMLTextAreaElement;
    /** 正文阅读区。 */
    preview: HTMLDivElement;
    /** Markdown 工具条。 */
    tools: HTMLDivElement;
    /** 字数。 */
    chars: HTMLSpanElement;
    /** 错误行（隐藏时为 `hidden`）。 */
    error: HTMLDivElement;
    /** 底部提示行。 */
    foot: HTMLDivElement;
    footText: HTMLElement;
    /** 自绘菜单（挂在根节点里，绝对定位）。 */
    menu: HTMLDivElement;
    /** 自绘悬浮提示：替代系统 title，随按钮显示在面板内。 */
    tip: HTMLDivElement;
}
/**
 * 造面板骨架（尚未挂进文档）。
 *
 * @returns 面板需要的全部元素引用。
 */
export declare function createNoteParts(): NotePanelParts;
