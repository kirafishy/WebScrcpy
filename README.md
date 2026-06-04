# WebScrcpy

一句话描述：一个基于浏览器的 Android 实时投屏与控制工具，目标是在 Web 页面中实现 QtScrcpy 风格的全量功能。

## 这是什么

WebScrcpy 是一个 Browser-first 的 Android 投屏控制项目设计。它计划使用 WebUSB/WebADB 连接 Android 设备，通过 ScrcpyServer 获取实时音视频流，并在浏览器中完成投屏、控制、文件传输、APK 安装、截图、录屏、剪贴板同步、按键映射、多设备和群控。

核心架构和需求整理在 `docs/` 目录。当前已实现完整投屏链路：连接、音视频、
鼠标键盘控制、侧边工具栏、文件管理、剪贴板双向同步、录屏、拖拽上传、
按键映射（点击/摇杆/FPS 视角）。已在真机（Android 16）验证投屏。
剩余多设备群控、WiFi 无线连接、AI 对话为后续规划。

## 怎么跑

先 clone 仓库：

```bash
git clone https://github.com/kirafishy/WebScrcpy.git
cd WebScrcpy
```

安装依赖：

```bash
npm install
```

下载 scrcpy-server 二进制（投屏必需，v3.3.3，GPLv3 不入库）：

```bash
npm run fetch-server
```

启动前端：

```bash
npm run dev
```

启动 Companion Service：

```bash
npm run companion:dev
```

运行测试：

```bash
npm test
```

构建：

```bash
npm run build
```

用 Chrome 或 Edge 打开 Vite 输出的本地地址（需 localhost 或 HTTPS 安全上下文），
插入已开启「USB 调试」的 Android 设备，点击「连接」授权后自动开始投屏。
WiFi 模式需启动 Companion Service（`npm run companion:dev`，当前仅健康检查骨架）。

## 用了什么

- Browser-first Scrcpy Client 架构。
- Chromium WebUSB。
- Tango WebADB / Scrcpy 生态，也就是 `@yume-chan/*`。
- ScrcpyServer 作为 Android 设备端服务。
- WebCodecs 进行浏览器端视频解码。
- React、TypeScript、Vite 作为前端技术栈。
- Node.js Companion Service 作为可选增强后端。

## 主要功能

已实现：

- Android 实时投屏（H.264 + WebCodecs）。
- 鼠标、键盘和多点触控控制 + 侧边工具栏（电源/音量/Home/Back/旋转/截图等）。
- USB 直连。
- 文件传输、APK 安装、拖拽上传。
- 截图和录屏（webm）。
- 剪贴板双向同步（可开关）。
- 音频转发（Opus）。
- 可视化 Key Mapping 编辑器（点击/摇杆/FPS 视角）。

规划中：

- WiFi 无线连接（需 Companion Service）。
- 多设备连接和群控。
- AI 对话、大文件分块进度、按键映射模板库。

## 许可

WebScrcpy 计划采用 AGPLv3 + Commercial License 双重许可。免费版本需遵守 AGPLv3，闭源商业使用、白标、OEM、私有化交付或商业支持需要单独商业授权。
