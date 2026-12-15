/** 唤起结论：`focused:false` 是结论不是异常，调用方一律按 200 处理。 */
export type FocusBrowserOutcome = {
    readonly focused: true;
} | {
    readonly focused: false;
    readonly reason: 'unsupported' | 'module-missing' | 'not-focused';
};
/**
 * 从起始目录向上找包里的 runtime 模块。
 *
 * 源码跑（`src/host/`）与构建后跑（`lib/index.js`）所在的深度不同，不能写死相对路径；
 * 以 `runtime/electron-helper/linux-activate.js` 为锚点向上找包根，最多 6 层。
 *
 * @param start - 起始目录（通常是当前模块所在目录）。
 * @returns 模块绝对路径；找不到时返回 undefined。
 */
export declare function locateLinuxActivate(start: string): string | undefined;
/**
 * 把浏览器窗口叫回前台。
 *
 * @param platform - 仅测试注入；缺省取 `process.platform`。
 * @returns 仅 Linux 且激活成功时为 `{focused:true}`；其余给出具体原因，从不抛错。
 */
export declare function focusBrowserWindow(platform?: NodeJS.Platform): Promise<FocusBrowserOutcome>;
