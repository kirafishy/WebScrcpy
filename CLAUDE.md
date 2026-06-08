# CLAUDE.md

此文件为 Claude Code（claude.ai/code）在本仓库工作时的项目指引。

## 项目概览

WebScrcpy 是一个 browser-first 的 Android 实时投屏与控制工具，目标是在 Web 页面中实现接近 QtScrcpy 的完整使用体验。当前架构主线是 Browser-first Scrcpy Client：通过 WebUSB/WebADB 与 Tango `@yume-chan/*` 生态直连 Android 设备，启动 ScrcpyServer，并在浏览器端完成音视频解码、渲染和控制。

无线连接、Companion Helper / Companion Service、ADB proxy、本机 `adb devices` 扫描、LAN 访问和后台任务不属于当前架构或当前可用功能；这些内容仅作为未来路线图候选保留。仓库中保留的相关代码和命令是历史原型或未来评估素材，不代表当前支持。

## 当前状态

项目已脱离早期工程骨架阶段，当前核心 USB 投屏、控制、文件管理、录屏、按键映射、AI 对话 UI 和三栏布局已经实现。当前主要工作是多设备群控完整接线，以及对旋转、快捷键、AI 流式输出等当前功能做真机验证。最新状态以根目录 `README.md`、`HANDOFF.md`、`PROGRESS.md` 和 `feature-list.json` 为准。

## 命令

```bash
# 开发
npm run dev              # 启动 Vite 前端开发服务器，当前主路径使用 USB 连接设备

# 构建
npm run build            # TypeScript 检查 + Vite 生产构建

# 测试
npm test                 # 运行全部 Vitest 测试
npm run test:watch       # Watch 模式
npx vitest run src/path/to/file.test.ts  # 运行单个测试文件

# 预览
npm run preview          # 预览生产构建

# 历史原型 / 未来候选调试入口，不属于当前主运行路径
npm run companion:dev    # 调试未接线 Companion 原型；不代表无线连接当前可用
npm run companion:test   # 运行 server/Companion 原型相关测试
```

## 架构

```
Browser Frontend (React + TypeScript + Vite)
├── WebUSB/WebADB → 当前唯一连接主线（USB direct）
├── Tango @yume-chan/* → Scrcpy client protocol
├── WebCodecs → H.264 / Opus 解码
├── Canvas/WebGL → 渲染
├── Zustand → 状态管理
└── IndexedDB → 设备配置、按键映射、任务历史

Future Roadmap Candidates（非当前架构）
├── WiFi ADB / 无线连接
├── Companion Helper / Companion Service
├── ADB proxy / 本机设备扫描
├── LAN 访问
└── 后台任务
```

关键设计模式：
- **DeviceSession**：每台已连接设备拥有独立 session（视频、音频、控制、文件任务）。
- **GroupController**：向多设备广播安全控制事件；必须显式启用，不自动广播高风险操作。
- **Control priority**：优先使用 Scrcpy control protocol，ADB shell input 仅作为 fallback。
- **Codec default**：H.264 + WebCodecs + Canvas/WebGL，目标 30-60 FPS。

## 技术栈

- Frontend: React, TypeScript, Vite, Zustand, lucide-react
- Testing: Vitest, Testing Library, Playwright
- Storage: IndexedDB（结构化数据）、localStorage（UI preferences）
- License: AGPLv3 + Commercial dual license

## 仓库约束

- 所有文档、commit message 和 agent 输出必须使用**中文**。
- 每次 agent 回复以 `喵~` 结尾。
- `docs/private/` 已 gitignored，禁止提交。
- `.git/config` 未配置 Git remote（Windows ACL 问题），推送使用完整 URL：
  ```bash
  git push https://github.com/kirafishy/WebScrcpy.git main
  ```
- 浏览器支持范围：Chrome、Edge、Chromium。必须在 localhost 或 HTTPS 安全上下文中运行。
- TDD 工作流：先写失败测试，再做最小实现，最后验证通过。

## 关键文档

- `README.md` — 当前可运行状态、已实现功能、待完成或待验证事项
- `HANDOFF.md` — 最新 agent 交接状态和下一步任务
- `PROGRESS.md` — 累积进度记录和架构决策日志
- `feature-list.json` — 剩余功能、验证项和状态追踪
- `COMPANION.md` — 历史 Companion Helper 方案 / 未来路线图候选参考，不是当前实现权威
- `DESIGN.md` — 当前 UI 视觉设计令牌与风格参考
- `docs/private/` — 私有参考资料，已 gitignored，禁止提交
- `docs/design-previews/` — 设计预览静态页面
