/** 设置页「右键菜单」卡的菜单项目录：id、文案与是否仅桌面端有。 */
/** 设置页的固定项顺序（按桌面端排法；网页端会忽略 open-site / reload 两项）。 */
export declare const MENU_ORDER: readonly ["open-site", "show-balance", "balance-list", "show-environment", "todo", "note", "whisper", "chat", "meme", "sleep", "anim", "display", "reload", "home", "more"];
/** 一级菜单项 id：叶子取 action，分支取分支 id。 */
export type MenuItemId = (typeof MENU_ORDER)[number];
/** 菜单文案的唯一来源：设置页列表与两端菜单都从这里取，改文案只改这一处。
 *  sleep 一项在菜单里随状态显示「睡觉」或「起来」，这里给两者合写的说明。 */
export declare const MENU_LABELS: Readonly<Record<MenuItemId, string>>;
/** 只有桌面端才有的项：网页端不显示，但可以在设置页里决定它们在桌面端的位置。 */
export declare const MENU_DESKTOP_ONLY: ReadonlySet<MenuItemId>;
