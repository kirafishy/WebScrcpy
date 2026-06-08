# Repository Guidelines

## 项目结构与模块组织

WebScrcpy 是一个 Browser-first Android 投屏与控制工具，前端使用 React、TypeScript 和 Vite。核心源码位于 `src/`：`src/scrcpy/` 处理 Scrcpy 会话、音视频、控制桥和录制；`src/adb/` 处理 WebADB 传输；`src/components/` 存放 UI 组件；`src/device/`、`src/files/`、`src/keymap/`、`src/hotkeys/` 分别负责设备状态、文件服务、按键映射和快捷键。Companion Service 位于 `server/`，脚本位于 `scripts/`，静态资源位于 `public/`。架构、需求、安全和许可文档在 `docs/`，最新交接状态以 `HANDOFF.md` 为准。

## 构建、测试与开发命令

- `npm install`：安装依赖，使用 `package-lock.json` 保持版本一致。
- `npm run fetch-server`：下载投屏所需的 `scrcpy-server` 二进制文件。
- `npm run dev`：启动 Vite 前端开发服务器。
- `npm run companion:dev`：启动本地 Companion Service。
- `npm test`：运行全部 Vitest 测试。
- `npm run companion:test`：只运行 `server/` 测试。
- `npm run build`：执行 TypeScript project build 并生成 Vite 生产构建。
- `npm run preview`：预览生产构建。

## 代码风格与命名约定

项目启用 TypeScript `strict`、`noUnusedLocals` 和 `noUnusedParameters`。优先使用显式类型边界、纯函数和小模块。React 组件使用 PascalCase，例如 `DeviceCard.tsx`；hooks 使用 `useXxx.ts`；普通模块使用 kebab-case，例如 `video-renderer.ts`。测试文件与源码同目录，命名为 `*.test.ts` 或 `*.test.tsx`。新增 UI 图标优先使用 `lucide-react`。

## 测试指南

测试框架是 Vitest，环境为 `jsdom`，全局 setup 在 `src/test/setup.ts`。组件测试使用 Testing Library，状态、协议和服务逻辑使用单元测试。新增功能应覆盖关键行为和失败路径；修复 bug 时先添加能复现问题的测试。单文件验证示例：`npx vitest run src/scrcpy/session.test.ts`。

## Commit 与 Pull Request 规范

提交历史使用 Conventional Commits，例如 `feat(ui): 引入主题切换`、`fix(keymap): 修复拖拽坐标偏移`、`docs: 整理交接文档`。PR 应说明变更目的、主要实现、验证命令和风险；涉及 UI 时附截图或录屏；涉及设备、WebUSB、ADB 或安全逻辑时注明真机验证范围和未验证项。

## 安全与配置提示

不要提交 `scrcpy-server` 二进制来源不明的文件、API Key、设备私密信息或本地路径凭据。Companion Service 默认应只监听 `127.0.0.1`；启用局域网访问时必须加入鉴权。浏览器调试需使用 localhost 或 HTTPS，并优先在 Chrome、Edge 或 Chromium 中验证。
