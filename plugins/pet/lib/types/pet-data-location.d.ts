/** 启动期数据根覆盖：独立模式入口写入，宿主只读。 */
export declare const DATA_DIR_ENV = "DSH_PET_DATA_DIR";
/** 本地候选目录：独立模式入口写入，托盘据此显示开关并定位标记。 */
export declare const LOCAL_DATA_DIR_ENV = "DSH_PET_LOCAL_DATA_DIR";
/**
 * 标记文件路径。
 * @param localDir - 程序根下的本地数据目录。
 * @returns `<localDir>/.enabled`。
 */
export declare function localMarkerPath(localDir: string): string;
/**
 * 本地数据目录此刻是否启用。
 * @param localDir - 程序根下的本地数据目录。
 * @returns 标记存在时为 true。
 */
export declare function isLocalDataEnabled(localDir: string): boolean;
/**
 * 切换本地数据目录。
 *
 * 只增删标记，不移动也不删除已有数据：关掉后本地目录里那份配置原样保留，重新开启继续使用。
 * @param localDir - 程序根下的本地数据目录。
 * @param enabled - true 建标记并确保目录存在；false 删除标记。
 * @throws 开启时目录不可写，或关闭时删除失败。
 */
export declare function setLocalDataEnabled(localDir: string, enabled: boolean): void;
/**
 * 按标记解析本次启动的数据根。
 * @param home - DSH 主目录。
 * @param localDir - 程序根下的本地候选目录。
 * @returns 标记存在时为 `localDir`，否则为 `<home>/dsh-pet`。
 */
export declare function resolveStartupDataDir(home: string, localDir: string): string;
/**
 * 当前生效的插件数据根。
 *
 * 独立模式入口启动时把解析结果写进 {@link DATA_DIR_ENV}；没有参数通道可用的模块（宿主装配、
 * 独立模式的设置与运行状态）经这里取值，保证「配置读哪个目录」与「日志写哪个目录」不会分叉。
 * @param home - DSH 主目录；未被覆盖时用它推默认目录。
 * @returns 覆盖值，或 `<home>/dsh-pet`。
 */
export declare function currentPetDataDir(home: string): string;
