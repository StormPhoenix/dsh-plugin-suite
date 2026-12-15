/** 一次唤起尝试的结论：`revealed:false` 是结论不是异常，调用方一律按 200 处理。 */
export type RevealOutcome = {
    revealed: true;
    command: string;
} | {
    revealed: false;
    reason: 'not-desktop' | 'spawn-failed';
    message?: string;
};
/** 记日志用的最小接口：`FileLogger` 满足它，测试替身也满足。 */
export interface RevealLogger {
    info?(message: string): void;
    warn?(message: string): void;
}
/** 唤起 URL：协议只表示「把主窗口叫回前台」，不带其它参数。 */
export declare function revealUrl(scheme: string): string;
/**
 * 唤起用到的平台命令。
 *
 * win32 只能是 explorer：`cmd /c start` 与 PowerShell 都是宿主的子进程，继承不到前台权限；
 * explorer 走 shell 的 `ShellExecute`，把请求交给已运行的 shell 处理。
 *
 * win32 必须给**绝对路径**：宿主的 PATH 未必含 `C:\Windows`（被启动器注入过的环境就是这样），
 * 按名字起会直接 `ENOENT`——唤起一次都不会发生，而且只表现为「点了没反应」。
 *
 * @param platform - `process.platform` 的取值。
 * @param scheme - 唤起协议名（配置 `revealScheme`）。
 * @param systemRoot - Windows 目录；缺省取 `SystemRoot` / `WINDIR`，都没有才退回 `C:\Windows`。
 * @returns 可执行文件名与参数（URL 就是唯一参数）。
 */
export declare function revealCommand(platform: NodeJS.Platform, scheme: string, systemRoot?: string): {
    command: string;
    args: string[];
};
/**
 * 组装给子进程用的环境：去掉 `ELECTRON_RUN_AS_NODE`。
 *
 * 宿主自己就是被这个变量以纯 Node 模式拉起来的；透传下去，协议处理器（DSH 的 exe）会以 node 模式
 * 跑、开不了窗口，然后立刻退出——协议空转，连日志都没有（与 issue #63 同一个坑）。
 *
 * @param base - 起始环境（通常是 `process.env`）。
 * @returns 副本；`base` 本身不被修改。
 */
export declare function openerEnv(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv;
/**
 * 起 opener 用的 spawn 选项。
 *
 * `detached: true` 不是可选项：explorer 只在**没有控制台**时才把参数当「协议打开」转发给已运行的
 * shell，跟着宿主继承控制台时它启动完就退，窗口一次都不会被叫醒。这与「PowerShell 不能 detached」
 * 不矛盾——那条是 `DETACHED_PROCESS` 撞上 `CREATE_NO_WINDOW` 让进程根本起不来，边界按子进程类型定。
 *
 * @param base - 起始环境（通常是 `process.env`）。
 * @returns 传给 `spawn` 的选项；`env` 已剔除 `ELECTRON_RUN_AS_NODE`。
 */
export declare function openerSpawnOptions(base: NodeJS.ProcessEnv): {
    stdio: 'ignore';
    windowsHide: true;
    detached: true;
    env: NodeJS.ProcessEnv;
};
/**
 * 起一个进程去打开协议，`spawn` 事件到达即算成功。
 *
 * 判定只看「进程起没起来」：真正把窗口提到前台的是协议处理器与首实例，opener 成功启动后自己会退出。
 *
 * @param spec - 命令与参数（{@link revealCommand} 的产物，测试也可传任意命令）。
 * @param logger - 可选日志出口；只记失败。
 * @returns 唤起结论，永不 reject。
 */
export declare function spawnOpener(spec: {
    command: string;
    args: string[];
}, logger?: RevealLogger): Promise<RevealOutcome>;
/**
 * 把桌面宿主主窗口叫回前台。
 *
 * @param scheme - 唤起协议名（配置 `revealScheme`）；缺省时按 `dsh` 处理，不留「不唤起」的空档。
 * @param logger - 可选日志出口；只记结论，不刷屏。
 * @returns 唤起结论；非桌面宿主直接给 `not-desktop`，不 spawn 任何进程。
 */
export declare function revealDesktopWindow(scheme: string | undefined, logger?: RevealLogger): Promise<RevealOutcome>;
