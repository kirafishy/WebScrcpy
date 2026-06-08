# WebScrcpy

[![Deploy to Cloudflare Pages](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/kirafishy/WebScrcpy)

> Cloudflare Pages 部署建议：Framework preset 选择 `Vite`，Build command 填 `npm run fetch-server && npm run build`，Build output directory 填 `dist`。

## 这是什么

WebScrcpy 是一个 browser-first 的 Android 实时投屏与控制工具：在 Chrome / Edge / Chromium 中通过 WebUSB / WebADB 直连 Android 设备，启动 ScrcpyServer，并在浏览器里完成音视频解码、画面渲染、设备控制、文件管理、按键映射和 AI 辅助操作。

当前版本的权威主线是 **USB / WebUSB / WebADB**。无线 ADB、Companion Helper、ADB proxy、本机 `adb devices` 扫描、LAN 访问和后台任务只作为未来路线图候选保留，不属于当前可用功能。

## 怎么跑

1. clone 仓库：

   ```bash
   git clone https://github.com/kirafishy/WebScrcpy.git
   cd WebScrcpy
   ```

2. 安装依赖：

   ```bash
   npm install
   ```

3. 下载 ScrcpyServer 二进制：

   ```bash
   npm run fetch-server
   ```

   该命令会下载投屏必需的 `scrcpy-server` v3.3.3。二进制本身不入库。

4. 启动开发服务器：

   ```bash
   npm run dev
   ```

5. 打开 Vite 输出的本地地址，用 Chrome / Edge / Chromium 访问。

6. 插入已开启「USB 调试」的 Android 设备，点击页面里的「连接设备」，在设备端确认 ADB 授权。连接成功后会自动开始投屏。

7. 可选验证：

   ```bash
   npm test
   npm run build
   ```

> 注意：这个仓库不是 Python 项目，不存在 `requirements.txt` / `main.py` 启动路径，也不使用 `.env` 里的 `UNITY2_API_KEY`。如果你看到类似 `pip install -r requirements.txt`、`python main.py` 或 `UNITY2_API_KEY=xxx` 的模板，那不适用于当前 WebScrcpy。

## 用了什么

- **浏览器主线**：React、TypeScript、Vite。
- **Android 连接**：Chromium WebUSB + Tango `@yume-chan/adb` / `@yume-chan/adb-daemon-webusb`。
- **投屏协议**：Tango `@yume-chan/adb-scrcpy`、`@yume-chan/scrcpy`、ScrcpyServer v3.3.3。
- **音视频**：WebCodecs、Canvas、`@yume-chan/scrcpy-decoder-webcodecs`，视频默认 H.264，音频为 Opus。
- **状态与存储**：React state、IndexedDB（`idb`）、localStorage。
- **UI 图标**：`lucide-react`。
- **测试**：Vitest、Testing Library、jsdom、fake-indexeddb。
- **AI API**：不使用 Unity2.ai API。当前 AI 面板支持 Anthropic API 和 OpenAI-compatible API；默认 Anthropic 兜底模型为 `claude-haiku-4-5-20251001`，也可以在页面中配置自定义 Base URL、API Key 和模型。

## 主要功能

- USB 连接：通过 WebUSB / WebADB 连接 Android 设备，连接后自动启动投屏。
- 实时投屏：浏览器端解码并渲染 Scrcpy 视频流，画面等比撑满容器。
- 音频转发：Opus 音频解码播放，默认静音，避免浏览器自动播放限制。
- 设备控制：鼠标触控、键盘、滚轮、剪贴板双向同步。
- 侧边工具栏：电源、音量、Home、Back、旋转、截图、录屏、剪贴板操作。
- 文件管理：浏览 `/sdcard/`、上传、下载、删除、APK 安装、隐藏文件切换、常用目录置顶和进度提示。
- 拖拽上传：拖文件到投屏画面；普通文件上传到设备，`.apk` 自动安装。
- 录屏：通过 MediaRecorder 录制画面和音频并下载 webm。
- 按键映射：tap、joystick、FPS 视角，可视化编辑器，录制按键模式，预设模板，JSON 导入导出，IndexedDB 持久化，`~` 切换映射运行模式。
- 全局快捷键：默认 F9-F12 绑定截图、录屏、旋转和静音，可在设置区录制自定义快捷键。
- AI 对话与 Agent UI：支持流式输出、模型列表读取、基础设备上下文和安全动作确认 UI。
- 多设备群控骨架：`GroupView` 和 `GroupController` 已存在，但多设备同时投屏和广播操作仍未完整接线。
- 三栏布局与主题：左侧设备/设置，中间投屏，右侧文件/AI/按键映射；默认 Unity 主题，支持 Unity、白天、黑夜和跟随系统。

## 当前不支持什么

这些内容在仓库里可能还能看到历史代码或文档，但不代表当前可用：

- WiFi ADB / 无线连接。
- Companion Helper / Companion Service 用户路径。
- ADB proxy / 本机 `adb devices` 扫描。
- LAN 访问。
- 后台任务 / 常驻服务。
- Unity2.ai API 集成。

## 可移除的过期文件候选

下面是本次代码审阅后识别出的 **候选清单**。我没有直接删除它们，因为删除会影响测试数量、历史文档和未来路线图判断；如果要清理，建议单独开一次删除任务，先确认是否还需要保留未来候选。

### 高置信度历史原型 / 当前主线不使用

- `src/components/WifiConnect.tsx`：WiFi ADB UI 原型；当前 App 不导入，当前范围也不支持无线连接。
- `src/adb/wifi-transport.ts`：通过 Companion WebSocket 代理 ADB 的历史实现；当前 WebUSB 主线不使用。
- `src/app/companionHealth.ts` 和 `src/app/companionHealth.test.ts`：早期 Companion 健康检查客户端；当前 UI 不暴露 Companion 检查入口。
- `server/health.ts`、`server/server.ts`、`server/index.ts`、`server/*.test.ts`：Companion 原型服务；仅由 `npm run companion:dev` / `npm run companion:test` 使用，不属于当前主线。
- `package.json` 中的 `companion:dev`、`companion:test` scripts：如果确认彻底不再维护 Companion 原型，可以随 `server/` 一起移除。

### 可评估移除，但风险更高

- `src/components/Tabs.tsx` 和 `src/components/Tabs.test.tsx`：当前右栏已改为 `right-activity-bar`，主 App 不再导入 `Tabs`；但它是通用 UI 组件，未来仍可能复用。
- `src/components/AgentControlPanel.tsx`：当前 `AiChat` 直接渲染 `AgentStepCard` 和 `SensitiveActionDialog`，主 App 未导入该组件；但它可能是独立 Agent 控制面板候选。
- `src/device/session.ts`、`src/device/store.ts` 及对应测试：早期 `DeviceSession` / Zustand store 抽象；当前 `App.tsx` 主要使用本地 state，但这些模块仍记录早期架构意图，删除前要确认不会影响后续多设备重构。

### 建议保留

- `COMPANION.md`：虽然是历史方案，但已经明确标注为“历史方案 / 未来路线图候选”，适合作为未来重启无线方向时的参考。
- `PROGRESS.md`、`HANDOFF.md`、`feature-list.json`：当前项目状态、历史决策和剩余任务的权威记录，不应作为普通过期文件删除。
- `scripts/fetch-server.ts`：当前投屏必需，用来下载 ScrcpyServer。

## 开发命令

```bash
npm run dev              # 启动 Vite 开发服务器
npm run fetch-server     # 下载 scrcpy-server v3.3.3
npm test                 # 运行全部 Vitest 测试
npm run test:watch       # Watch 模式
npm run build            # TypeScript 检查 + Vite 生产构建
npm run preview          # 预览生产构建
```

历史原型命令：

```bash
npm run companion:dev
npm run companion:test
```

这两个命令只用于维护者调试未接线 Companion 原型，不代表当前用户路径。

## 真机使用前提

- 浏览器必须是 Chrome、Edge 或其它 Chromium。
- 页面必须运行在 localhost 或 HTTPS 安全上下文中。
- Android 设备需要开启「开发者选项」和「USB 调试」。
- 首次连接时需要在设备端确认 ADB 授权。

## 待完成或待验证

- 多设备群控：`GroupView` 和 `GroupController` 已有骨架，但 App 当前仍以单个 `ScrcpySession` / `canvasRef` 为主，多个设备同时投屏和广播操作 UI 还需要完整接线。
- AI 对话真链路：代码已实现，仍需要使用真实 API Key 验证不同 provider 的模型列表和流式输出。
- 真机验证：旋转按钮、快捷键自定义、按键映射录制模式、文件上传下载 Toast 和多设备群控需要继续真机验证。

## 许可

WebScrcpy 计划采用 AGPLv3 + Commercial License 双重许可。免费版本需遵守 AGPLv3；闭源商业使用、白标、OEM、私有化交付或商业支持需要单独商业授权。
