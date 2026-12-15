# DS Pet

本目录是可独立安装的 `dsh-pet` Bundle，只挂载桌宠条目。通过目标 Desktop 插件管理页面选择本目录安装，不选择仓库根目录。目录安装后必须保留本目录。

包包含预构建 Host、Client、Electron Helper 和动画素材；客户端模块 ID 为 `dsh-pet`，包清单声明同名客户端入口，设置页面提供桌宠配置。启停和卸载不会控制 Memory。

当前内容同步自上游 `PC2005-cloud/dsh-pet` 的 `v0.3.8`（commit `593b9b0`），套件版本号为 `0.3.8-local.1`。

默认配置在 [config.jsonc](assets/config.jsonc)，用户配置、聊天记忆与桌宠素材保存在 `$DSH_HOME/dsh-pet/`。聊天与碎碎念可能调用模型；禁用相应功能可停止对应请求。迁移安装不删除用户数据。

## 相对上游的定制

只有两处行为定制：

1. **双击桌宠本体 = 唤起 DSH Desktop**（把主窗口叫回前台）。
2. **Windows 桌面宿主下优先走 Desktop 的窗口激活通道**，不再依赖 `dsh:` 协议是否注册。

双击实现落在 `runtime/electron-helper/sprite.js`：`click` 监听加 `e.detail < 2` 守卫（双击第二下不再重复播点击动画），并注册 `dblclick` 交给 `onOpenDsh()`，复用上游已有的 `pet:open-site` 通道。因此双击与上游自带的 `Ctrl/Cmd + 左键`、右键菜单「打开软件」走同一条路径，不额外维护 IPC 与方法。

「打开软件」在桌面形态下的去向（`runtime/electron-helper/main.js`）：

- 有激活通道（宿主注入 `DSH_PET_DESKTOP_PID`）：helper 先调用 `AllowSetForegroundWindow(<Desktop PID>)`（`koffi`，可选依赖）把自己的前台权限让给 Desktop，再经 bridge `/activate-desktop` 请宿主发 `{type:'activate-window'}`，由壳恢复、显示并聚焦主窗口。**不依赖系统协议注册**——DSH Desktop 的开发版（未打包、注册表里没有 `dsh:`）同样有效。
- 没有通道（旧 Desktop / 非 Windows / 手动 `start-desktop`）：原路 `shell.openExternal('dsh://open')`，协议也打不开时回落浏览器打开站点。
- 有通道但被壳拒绝（`focus-denied`、前台被别的窗口占着等）：只记日志，不再二次抢前台——再开一次协议只会再抢一次，开发版还会弹「获取打开此'dsh'链接的应用」框。

`koffi` 装不上时激活器报 `native-unavailable` 并回落到 `dsh://open`，插件其余功能不受影响。

拖拽或拖拽刚结束（`justDragged` 100ms 冷却）时不触发，避免抢占上游「双击第二下按住拖 = 弹弓」的手势。

激活链最早在 `0.3.7-local.*` 出现过（`koffi` + `pet:activate-desktop` + Host 关联 IPC），同步到 `v0.3.8` 时整体移除；现在按同一份契约补回：`src/host/window-activation.ts` 负责宿主侧 IPC 客户端，`runtime/electron-helper/windows-activation.js` 负责 helper 侧的前台授权，两端用 `desktopActivationPid` / `desktopPid` 校验进程边界上的 PID。

## 构建

产物（`lib/`、`runtime/electron-helper/shared-core.js`）随包提交，日常安装不需要构建。修改源码后在仓库根执行 `pnpm install --ignore-scripts`，再在本目录执行：

```sh
pnpm run build          # tsdown（lib/）+ scripts/build-desktop-core.mjs（shared-core.js）
pnpm run lint
pnpm run test           # 只有 src/shared 的用例能在本布局跑通，见下
```

套件 workspace 关闭了 peer 自动安装（`autoInstallPeers: false`），因此两件事必须在具备 DSH 依赖的环境（上游 clone）里做，不在本目录重跑：

- `pnpm run types`（`scripts/gen-types.mjs`）与上游 `scripts/prepare.js` 的发布链生成 `lib/types/`，需要 `@deepseek-ai/*` 的类型声明；
- `src/host`、`src/standalone` 的测试会 import 这些 peer 包，缺包时直接 `ERR_MODULE_NOT_FOUND`。

`shared-core.js` 由 `src/shared/` 生成，不要手改。升级本目录的构建产物后需完全退出并重启 Desktop；刷新页面不足以生效（Host 与 Helper 都是独立进程）。替换运行中的 Helper 文件可能报 EPERM，退出 Desktop 后重试。来源与许可见 [来源说明](../../UPSTREAM.md)。
