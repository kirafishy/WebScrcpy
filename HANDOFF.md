# HANDOFF.md — 最新 Session 交接

## 当前状态

WebScrcpy 当前版本范围继续收敛为 USB / WebUSB / WebADB 主线。无线连接、Companion Helper、ADB proxy、本机 `adb devices` 扫描、LAN 访问和后台任务不属于当前版本可用功能、当前架构或近期待接线范围；这些内容仅作为未来路线图候选保留。

最近完成：修复 Agent 触控坐标路径，并修复连续任务完成后模型返回缺少 `packageName` 的 `launch` action 时冒泡为全局错误的问题。Agent `tap` / `swipe` 不再走 `adb shell input tap/swipe` 和 `wm size` 坐标，而是复用 Scrcpy control `injectTouch`；`swipe.durationMs` 保留为分段 `move` 事件的总时长。无效 action 参数现在会转换为 `take_over`，停止自动执行并等待人工接管。

## 本次变更重点

- `src/agent/device-agent-adapter.ts`
  - Agent `tap` 改为 `injectTouch('down')` + `injectTouch('up')`。
  - Agent `swipe` 改为 `injectTouch('down')` + 分段 `injectTouch('move')` + `injectTouch('up')`，并保留 `durationMs` 总时长。
  - 删除触控动作对 `wm size`、`input tap`、`input swipe` 的依赖。
  - `open_url` 和 `launch` 仍保留 ADB shell 命令执行路径。
- `src/agent/device-agent-adapter.test.ts`
  - 新增/更新 tap、swipe 回归测试，确认不再调用 `wm size` 或 `input tap/swipe`。
  - 验证 Scrcpy controller 收到正确的 touch down/move/up 坐标、视频分辨率和滑动时长。
- `src/agent/agent-runner.ts`
  - 模型返回 JSON 可解析但 action 参数无效时，转换为 `take_over` 提案，不再作为全局 Agent 错误继续冒泡。
  - 保留 `launch.packageName` 必填 contract，不猜包名、不执行无效 launch。
- `src/agent/agent-runner.test.ts`
  - 覆盖“已自动执行一步后，下一轮返回空 `packageName` launch”的连续任务场景。
- `PROGRESS.md` / `feature-list.json`
  - 记录 Agent 触控坐标修复、架构决策、验证结果和待真机复测项。

## 验证结果

- 先运行 `npx vitest run src/agent/device-agent-adapter.test.ts`，新增测试失败，确认旧实现仍调用 `wm size` / `input tap/swipe`。
- `npx vitest run --exclude ".claude/**" src/agent/agent-runner.test.ts` 通过（1 file / 16 tests）。
- `npx vitest run --exclude ".claude/**" src/agent/device-agent-adapter.test.ts` 通过（1 file / 8 tests）。
- `npm test` 通过（43 files / 268 tests；jsdom 输出 navigation/toBlob 未实现提示，但退出码为 0）。
- `npm run build` 通过。

## ⚠️ 待真机验证（当前版本范围）

- Agent 点击坐标命中精度（普通主题 + Unity 主题）。
- Agent 滑动手势命中精度（普通主题 + Unity 主题）。
- Agent 连续任务：当前仍是单 action 循环 + 安全确认策略；如需一次返回多动作，需要单独扩展 action 协议。
- 旋转按钮（改为 ADB shell settings，需验证各 APP 是否生效）。
- 多设备群控完整接线 + 网格视图 + 广播操作。
- AI 对话流式输出（需 API Key）。
- 全局快捷键自定义录制 + 触发。
- 按键映射录制模式 + 预设模板 + 映射模式 toast。
- 文件上传/下载 toast。

## 已通过真机验证

- USB 连接投屏、刷新重连（自动重试）。
- 鼠标/键盘控制、工具栏按钮。
- 剪贴板双向同步、关闭开关。
- 录屏下载、侧边栏折叠。
- 按键映射：编辑/运行/FPS/摇杆角度/持久化/预设加载。
- 文件下载进度条。

## 未来路线图候选（非当前版本范围）

- **无线连接 / WiFi ADB**：当前 UI 不暴露无线连接入口，不承诺 WiFi ADB 链路可用。
- **Companion Helper / Companion Service**：当前不作为运行依赖、当前架构组件或近期待接线任务。
- **ADB proxy / 本机设备扫描**：`/adb-proxy`、`/adb-proxy-sessions`、本机 `adb devices` 扫描不纳入当前验收。
- **LAN 访问 / 后台任务 / 常驻服务**：当前不做；未来如需要必须单独重新设计安全模型、授权方式、连接生命周期和验收标准。

## 关键约束与经验

- **Agent 触控 owner**：tap/swipe 使用 Scrcpy control `injectTouch`，不要回退到 `adb shell input tap/swipe` 补坐标。
- **Agent 打开 APP**：当前 `launch` 需要 Android packageName，走 `monkey -p <package> -c android.intent.category.LAUNCHER 1`；按显示名称打开需要先解析 packageName，不是稳定原生命令。
- **scrcpy 版本锁定 3.3.3**：等 @yume-chan 出 4.x options 才能升。
- **Android 16 兼容**：v3.3.3 首个修复 SurfaceControl.createDisplay 崩溃。
- **旋转改为 ADB shell**：`settings put system user_rotation N`，支持所有 APP。
- **断开后重连**：`device.connect()` 可能抛 "Connection closed"，自动重试一次。
- **KeymapOverlay 定位**：`position: fixed` + JS 同步 canvas rect + transitionend 监听。
- **编辑模式鼠标穿透**：overlay `pointer-events:none`，只有 `.keymap-marker` 响应。
- **Git remote 未配置**：推送用 `git push https://github.com/kirafishy/WebScrcpy.git main`。
- **scrcpy-server.jar GPLv3**：不入库，`npm run fetch-server` 下载。
- **Vitest 范围**：`npm test` 排除 `.claude/**`，避免临时 worktree 中的历史测试污染当前仓库验证。
- **启动脚本**：当前项目没有 `init.ps1` / `init.sh`，以 `npm test` 和 `npm run build` 作为基础验证入口。

## 启动

```bash
npm install
npm run fetch-server       # 下载 scrcpy-server v3.3.3
npm run dev                # Chrome/Edge，USB 连接设备
npm test                   # 全量测试（排除 .claude/** 临时 worktree）
npm run build              # tsc -b + vite
```

维护者调试未接线 Companion 原型时仍可使用 `npm run companion:dev`，但它不是当前主运行路径，也不代表无线连接当前可用。
