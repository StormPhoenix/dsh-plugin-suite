/**
 * $DSH_HOME（默认 ~/.dsh）；测试与独立模式共用这一处推导。
 * @returns DSH 主目录；未设 DSH_HOME 时回落到用户主目录下的 .dsh。
 */
export declare function dshHomeDir(): string;
/**
 * 独立模式的本地数据目录：程序根下的 data/。
 * @param programRoot - 程序根；控制台模式是包根，打包应用是 exe 所在目录。
 * @returns `<programRoot>/data`。
 */
export declare function localDataDir(programRoot: string): string;
/**
 * 插件用户数据根：配置、宠物素材、日志、AI 设置与运行状态的共同父目录。
 * @param home - DSH 主目录；显式传入以便测试注入，本函数不读环境变量。
 * @param localDir - 已解析的本地数据目录；给了就用它，否则回落到默认目录。
 * @returns `<home>/dsh-pet`，或 `localDir`。
 */
export declare function petDataDir(home: string, localDir?: string): string;
