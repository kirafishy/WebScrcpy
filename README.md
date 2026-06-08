# WebScrcpy

WebScrcpy 是一个基于浏览器的 Android 实时投屏与控制工具，目标是在 Web 页面中实现接近 QtScrcpy 的完整使用体验。

## 当前状态

核心 USB 投屏链路已经可用：WebUSB/WebADB 连接 Android 设备，启动 ScrcpyServer，浏览器端通过 WebCodecs 解码音视频，并支持鼠标、键盘、触控、剪贴板、文件管理、截图、录屏和按键映射。

当前版本只承诺 USB / WebUSB / WebADB 主线。无线 ADB、Companion Helper、ADB proxy、本机 `adb devices` 扫描、LAN 访问和后台任务不属于当前可用功能或近期待接线范围；这些内容仅作为未来路线图候选保留，后续如重启需要重新设计安全模型、连接模型和验收标准。

当前最新交接状态以根目录 `HANDOFF.md` 为准。

## 怎么跑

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

USB 投屏不需要 Companion，直接用 Chrome 或 Edge 打开 Vite 输出的本地地址即可。

运行测试：

```bash
npm test
```

如果本机存在 `.claude/worktrees` 里的旧 agent worktree 干扰测试发现范围，可只验证当前主工作区：

```bash
npx vitest run --exclude ".claude/**"
```

构建：

```bash
npm run build
```

用 Chrome 或 Edge 打开 Vite 输出的本地地址（需 localhost 或 HTTPS 安全上下文），插入已开启「USB 调试」的 Android 设备，点击「连接」授权后会自动开始投屏。

## 技术栈

- Browser-first Scrcpy Client 架构。
- Chromium WebUSB。
- Tango WebADB / Scrcpy 生态，也就是 `@yume-chan/*`。
- ScrcpyServer v3.3.3 作为 Android 设备端服务。
- WebCodecs + Canvas 进行浏览器端音视频解码和渲染。
- React、TypeScript、Vite 作为前端技术栈。

## 已实现功能

- USB 连接：WebUSB/WebADB 连接设备，连接后自动启动投屏。
- 实时投屏：H.264 + WebCodecs + Canvas，画面等比撑满容器。
- 音频转发：Opus 音频解码播放，默认静音。
- 设备控制：鼠标触控、键盘、滚轮、剪贴板双向同步。
- 侧边工具栏：电源、音量、Home、Back、旋转、截图、录屏、剪贴板操作。
- 文件管理：浏览、上传、下载、删除、APK 安装、隐藏文件切换、常用目录置顶和进度提示。
- 录屏：通过 MediaRecorder 录制画面和音频并下载 webm。
- 拖拽上传：普通文件上传到设备，`.apk` 自动安装。
- 按键映射：tap、joystick、FPS 视角，可视化编辑器，录制按键模式，PUBG/MOBA/FPS 预设，JSON 导入导出，IndexedDB 持久化，`~` 切换映射运行模式。
- 全局快捷键：默认 F9-F12 绑定截图、录屏、旋转和静音，可在设置中录制自定义快捷键。
- AI 对话：支持 Anthropic 和 OpenAI 兼容协议，自定义 Base URL，读取 `/models` 模型列表，流式输出。
- 三栏布局：左侧设备和设置，中间投屏，右侧文件、AI、按键映射标签页，左右栏可折叠。
- 主题设置：默认使用 Unity 主题，可在左侧“设置”区块通过下拉菜单切换 Unity、白天、黑夜和跟随系统；Unity 布局移除顶部运行指标、底部状态栏和主题 chip，中栏和右栏向上扩展，左栏折叠后保留品牌区折叠按钮，并以 activity bar 风格图标按钮展开折叠；右栏折叠后保留完整 `right-activity-bar` 作为展开入口。
- Toast 系统：用于文件操作、映射模式切换等全局浮动提示。

## 待完成或待验证

- 多设备群控：`GroupView` 和 `GroupController` 已有骨架，但 App 当前仍以单个 `ScrcpySession` / `canvasRef` 为主，多个设备同时投屏和广播操作 UI 还需要完整接线。
- AI 对话真链路：代码已实现，仍需要使用真实 API Key 验证不同 provider 的模型列表和流式输出。
- 真机验证：旋转按钮、快捷键自定义、按键映射录制模式、文件上传下载 Toast 和多设备群控需要继续真机验证。

## 未来路线图候选

- 无线 ADB / Companion Helper：当前 main 不暴露无线连接入口，不承诺 Companion 链路可用；仓库中保留的 `WifiConnect`、`WifiAdbTransport`、Companion health/server 代码仅作为历史原型或未来评估素材。
- ADB proxy / 本机设备扫描：不再作为当前近期待接线任务。未来如重启，需要重新定义安全模型、用户授权、连接生命周期、分发方式和真机验收标准。
- LAN 访问、后台任务、常驻服务：当前不做，未来如需要必须单独做架构决策。

## 许可

WebScrcpy 计划采用 AGPLv3 + Commercial License 双重许可。免费版本需遵守 AGPLv3，闭源商业使用、白标、OEM、私有化交付或商业支持需要单独商业授权。
