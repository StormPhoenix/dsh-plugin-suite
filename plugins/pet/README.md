# DS Pet

本目录是可独立安装的 `dsh-pet` Bundle，只挂载桌宠条目。通过目标 Desktop 插件管理页面选择本目录安装，不选择仓库根目录。目录安装后必须保留本目录。

包包含预构建 Host、Client、Electron Helper 和动画素材；客户端模块 ID 为 `dsh-pet`，包清单声明同名客户端入口，设置页面提供桌宠配置。启停和卸载不会控制 Memory。

当前内容同步自上游 `PC2005-cloud/dsh-pet` 的 `v0.4.14`（commit `41adc39`），套件版本号为 `0.4.14-local.1`。

默认配置在 [config.jsonc](assets/config.jsonc)，用户配置、聊天记忆与桌宠素材保存在 `$DSH_HOME/dsh-pet/`。聊天与碎碎念可能调用模型；禁用相应功能可停止对应请求。迁移安装不删除用户数据。

## 相对上游的定制

只有两类行为定制：

1. **双击桌宠本体 = 唤起 DSH**（桌面形态下把主窗口叫回前台）。
2. **Windows 桌面宿主下优先走 Desktop 的窗口激活通道**，不依赖 `dsh:` 协议是否注册（开发版同样有效）。

双击实现落在 `runtime/electron-helper/sprite/init.js` 与 `runtime/electron-helper/sprite/input.js`：`click` 监听加 `e.detail < 2` 守卫（双击第二下不再重复播点击动画），并注册 `dblclick` 交给 `onOpenDsh()`。`onOpenDsh()` 复用上游与 `Ctrl/Cmd + 左键`、右键菜单「打开软件」同一条分派：桌面形态走 `petBridge.focusDshHost(config.revealScheme)`，其余形态走 `petBridge.openDshSite(ORIGIN)`。拖拽或拖拽刚结束（`justDragged` 100ms 冷却）时不触发，避免抢占上游「双击第二下按住拖 = 弹弓」的手势。

「打开/聚焦」在桌面形态下的去向（`runtime/electron-helper/main/ipc.js`）：

- 有激活通道（宿主注入 `DSH_PET_DESKTOP_PID`）：helper 先调用 `AllowSetForegroundWindow(<Desktop PID>)`（`koffi`，可选依赖）把自己的前台权限让给 Desktop，再经 bridge `/activate-desktop` 请宿主发 `{type:'activate-window'}`，由壳恢复、显示并聚焦主窗口。**不依赖系统协议注册**——DSH Desktop 的开发版（未打包、注册表里没有 `dsh:`）同样有效。
- 没有通道（旧 Desktop / 非 Windows / 手动 `start-desktop`）：走上游的协议唤起 `focusDesktopApp(revealScheme)`（`<revealScheme>://open`），协议也打不开时回落浏览器打开站点。
- 有通道但被壳拒绝（`focus-denied`、前台被别的窗口占着等）：只记日志，不再二次抢前台——再开一次协议只会再抢一次，开发版还会弹「获取打开此'dsh'链接的应用」框。

`koffi` 装不上时激活器报 `native-unavailable` 并回落到协议唤起，插件其余功能不受影响。

宿主侧：`src/host/window-activation.ts` 负责宿主私有进程 IPC 客户端（`activate-window` → `window-activated`，2s deadline，随插件 dispose）；`src/host/plugin/desktop/spawn.ts` 向 helper 注入 `DSH_PET_DESKTOP_PID` 并在 bridge 中拦截 `/activate-desktop`（不进浏览器可见的 HTTP 路由）；`runtime/electron-helper/windows-activation.js` 负责 helper 侧前台授权，两端用 `desktopActivationPid` / `desktopPid` 校验进程边界上的 PID。

## 构建

产物（`lib/`、`runtime/electron-helper/shared-core.js`）随包提交，日常安装不需要构建。修改源码后在仓库根执行 `pnpm install --ignore-scripts`，再在本目录执行：

```sh
pnpm run build          # tsdown（lib/）+ scripts/build-desktop-core.mjs（shared-core.js）
pnpm run types          # scripts/gen-types.mjs 生成 lib/types（tsc 声明）
pnpm run lint
pnpm run test
```

本目录的 DSH devDependencies 链接相邻的 `../../../deepseek-harness` 已构建源码仓库（与 Better Sidebar 相同口径），因此 `types` 与类型检查直接使用本地 DSH 0.3.0-rc.2 的类型声明。`typescript` 钉在 `5.5.2` 以匹配上游 lockfile：5.7+ 的泛型 `Uint8Array<ArrayBufferLike>` 会让上游 `src/host/voice/builtin-deepseek-asr.ts` 的 `BlobPart` 报错。

`shared-core.js` 由 `src/shared/` 生成，不要手改。升级本目录的构建产物后需完全退出并重启 Desktop；刷新页面不足以生效（Host 与 Helper 都是独立进程）。替换运行中的 Helper 文件可能报 EPERM，退出 Desktop 后重试。来源与许可见 [来源说明](../../UPSTREAM.md)。
