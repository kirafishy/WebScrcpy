# WebScrcpy

一句话描述：一个基于浏览器的 Android 实时投屏与控制工具，目标是在 Web 页面中实现 QtScrcpy 风格的全量功能。

## 这是什么

WebScrcpy 是一个 Browser-first 的 Android 投屏控制项目设计。它计划使用 WebUSB/WebADB 连接 Android 设备，通过 ScrcpyServer 获取实时音视频流，并在浏览器中完成投屏、控制、文件传输、APK 安装、截图、录屏、剪贴板同步、按键映射、多设备和群控。

核心架构和需求已整理在 `docs/` 目录中。当前处于工程骨架阶段，前端应用壳和 Companion Service 健康检查已可运行。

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

当前阶段可以打开 Vite 输出的本地地址，查看项目状态页，并使用"检查 Companion"按钮探测本机 `http://127.0.0.1:8081/healthz`。

## 用了什么

- Browser-first Scrcpy Client 架构。
- Chromium WebUSB。
- Tango WebADB / Scrcpy 生态，也就是 `@yume-chan/*`。
- ScrcpyServer 作为 Android 设备端服务。
- WebCodecs 进行浏览器端视频解码。
- React、TypeScript、Vite 作为前端技术栈。
- Node.js Companion Service 作为可选增强后端。

## 主要功能

- Android 实时投屏。
- 鼠标、键盘和多点触控控制。
- USB 直连和 Companion 增强 WiFi 连接。
- 文件传输和 APK 安装。
- 截图和录屏。
- 剪贴板同步。
- 音频转发。
- 可视化 Key Mapping 编辑器。
- 多设备连接和群控。

## 许可

WebScrcpy 计划采用 AGPLv3 + Commercial License 双重许可。免费版本需遵守 AGPLv3，闭源商业使用、白标、OEM、私有化交付或商业支持需要单独商业授权。
