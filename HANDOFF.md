# HANDOFF.md — 最新 Session 交接

## 当前状态

WebScrcpy 当前版本范围继续收敛为 USB / WebUSB / WebADB 主线。无线连接、Companion Helper、ADB proxy、本机 `adb devices` 扫描、LAN 访问和后台任务不属于当前版本可用功能、当前架构或近期待接线范围；这些内容仅作为未来路线图候选保留。

最近完成：继续收尾 README 项目介绍更新，并在标题下方新增 Cloudflare Pages 一键部署按钮。README 已按“项目名 / 这是什么 / 怎么跑 / 用了什么”组织，同时明确本仓库不是 Python / Unity2.ai 项目，不存在 `requirements.txt`、`main.py` 或 `UNITY2_API_KEY` 运行路径。

最近提交：`f3c292c merge: 合入 Unity 主题设置修复`

## 当前 README 覆盖内容

- 项目名：`WebScrcpy`
- 这是什么：browser-first Android 实时投屏与控制工具
- 怎么跑：`git clone`、`npm install`、`npm run fetch-server`、`npm run dev`、浏览器授权 WebUSB
- 用了什么：React / TypeScript / Vite、WebUSB / WebADB、Tango `@yume-chan/*`、ScrcpyServer v3.3.3、WebCodecs、Canvas、IndexedDB、Anthropic API / OpenAI-compatible API
- 主要功能：USB 投屏、音视频、设备控制、文件管理、拖拽上传、录屏、按键映射、快捷键、AI 对话、三栏布局、Unity 主题
- 当前不支持：WiFi ADB、Companion 用户路径、ADB proxy、本机 `adb devices` 扫描、LAN、后台任务、Unity2.ai API
- 可移除候选：历史 Companion / WiFi 原型、未接线通用组件和早期状态抽象

## 可移除候选结论

### 高置信度历史原型 / 当前主线不使用

- `src/components/WifiConnect.tsx`
- `src/adb/wifi-transport.ts`
- `src/app/companionHealth.ts`
- `src/app/companionHealth.test.ts`
- `server/health.ts`
- `server/server.ts`
- `server/index.ts`
- `server/*.test.ts`
- `package.json` 中的 `companion:dev` / `companion:test`

这些内容与 WiFi ADB / Companion / ADB proxy 相关；当前 UI 不暴露，当前主线不使用。若确认不再保留未来候选，可单独开删除任务。

### 可评估移除，但风险更高

- `src/components/Tabs.tsx` / `src/components/Tabs.test.tsx`：主 App 不再导入，但可能作为通用 UI 组件复用。
- `src/components/AgentControlPanel.tsx`：主 App 当前未导入，但可能作为独立 Agent 控制面板候选。
- `src/device/session.ts`、`src/device/store.ts` 及对应测试：早期 DeviceSession / Zustand store 抽象；当前 App 主要用本地 state，但删除前需确认不会影响多设备重构。

### 建议保留

- `COMPANION.md`：历史方案 / 未来路线图候选参考。
- `PROGRESS.md`、`HANDOFF.md`、`feature-list.json`：状态与决策权威记录。
- `scripts/fetch-server.ts`：当前投屏必需。

## 本次变更重点

- `README.md`
  - 完整重写项目介绍、运行方式、技术栈、主要功能、当前不支持内容和可移除候选清单。
  - 明确拒绝错误模板：不写 `pip install -r requirements.txt`、`python main.py`、`UNITY2_API_KEY=xxx`。
  - 新增 Cloudflare Pages 一键部署按钮，并标注 Pages 构建命令与输出目录。
- `PROGRESS.md` / `HANDOFF.md`
  - 记录 README 重写和过期文件审阅结论。

## 验证结果

- 已读取并核对：`package.json`、`src/main.tsx`、`src/App.tsx`、`src/ai/ai-provider-client.ts`、`feature-list.json`、`HANDOFF.md`、`COMPANION.md`、`AGENTS.md`、git 跟踪文件清单。
- 已复读 `README.md`，确认包含用户要求的核心结构，并且运行方式与当前项目真实状态一致。
- 本次没有删除文件，也没有运行测试；这是文档改写与代码结构审阅任务。
- 后台 Explore 子任务返回 API malformed response，未作为证据使用；结论基于主线程本地读取与搜索。

## ⚠️ 待真机验证（当前版本范围）

- 旋转按钮（改为 ADB shell settings，需验证各 APP 是否生效）
- 多设备群控完整接线 + 网格视图 + 广播操作
- AI 对话流式输出（需 API Key）
- 全局快捷键自定义录制 + 触发
- 按键映射录制模式 + 预设模板 + 映射模式 toast
- 文件上传/下载 toast

## 已通过真机验证

- USB 连接投屏、刷新重连（自动重试）
- 鼠标/键盘控制、工具栏按钮
- 剪贴板双向同步、关闭开关
- 录屏下载、侧边栏折叠
- 按键映射：编辑/运行/FPS/摇杆角度/持久化/预设加载
- 文件下载进度条

## 未来路线图候选（非当前版本范围）

- **无线连接 / WiFi ADB**：当前 UI 不暴露无线连接入口，不承诺 WiFi ADB 链路可用。
- **Companion Helper / Companion Service**：当前不作为运行依赖、当前架构组件或近期待接线任务。
- **ADB proxy / 本机设备扫描**：`/adb-proxy`、`/adb-proxy-sessions`、本机 `adb devices` 扫描不纳入当前验收。
- **LAN 访问 / 后台任务 / 常驻服务**：当前不做；未来如需要必须单独重新设计安全模型、授权方式、连接生命周期和验收标准。

## 关键约束与经验

- **scrcpy 版本锁定 3.3.3**：等 @yume-chan 出 4.x options 才能升
- **Android 16 兼容**：v3.3.3 首个修复 SurfaceControl.createDisplay 崩溃
- **旋转改为 ADB shell**：`settings put system user_rotation N`，支持所有 APP
- **断开后重连**：`device.connect()` 可能抛 "Connection closed"，自动重试一次
- **KeymapOverlay 定位**：`position: fixed` + JS 同步 canvas rect + transitionend 监听
- **编辑模式鼠标穿透**：overlay `pointer-events:none`，只有 `.keymap-marker` 响应
- **Git remote 未配置**：推送用 `git push https://github.com/kirafishy/WebScrcpy.git main`
- **scrcpy-server.jar GPLv3**：不入库，`npm run fetch-server` 下载
- **Vitest 范围**：`npm test` 排除 `.claude/**`，避免临时 worktree 中的历史测试污染当前仓库验证
- **启动脚本**：当前项目没有 `init.ps1` / `init.sh`，以 `npm test` 和 `npm run build` 作为基础验证入口

## 启动

```bash
npm install
npm run fetch-server       # 下载 scrcpy-server v3.3.3
npm run dev                # Chrome/Edge，USB 连接设备
npm test                   # 全量测试（排除 .claude/** 临时 worktree）
npm run build              # tsc -b + vite
```

维护者调试未接线 Companion 原型时仍可使用 `npm run companion:dev`，但它不是当前主运行路径，也不代表无线连接当前可用。
