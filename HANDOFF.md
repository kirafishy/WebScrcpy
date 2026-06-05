# HANDOFF.md — 最新 Session 交接

## 当前状态

WebScrcpy 蓝图功能全部完成，189 个测试通过，build 成功。
最近提交：`b7a5c56 feat: 完成蓝图全部功能并修复测试反馈`

## 已完成功能（全部）

- **连接**：WebUSB/WebADB（@yume-chan/adb 生态），连接即自动投屏
- **WiFi 连接**：Companion Service WebSocket→TCP 代理，自动扫描 adb devices 列表
- **投屏**：H.264 + WebCodecs + Canvas，画面等比撑满
- **音频**：自研 WebCodecs AudioPlayer（Opus 48kHz/2ch），默认静音
- **控制**：鼠标触控、键盘、滚轮、剪贴板双向同步
- **侧边工具栏**：电源/音量/Home/Back/旋转（系统级）/截图/录屏/剪贴板
- **文件管理**：浏览/上传/下载/删除/APK 安装，进度 toast，隐藏文件，常用目录置顶
- **录屏**：MediaRecorder 录画面+音频，下载 webm
- **拖拽上传**：拖文件/APK，.apk 自动安装
- **按键映射**：tap/joystick/FPS 引擎 + 可视化编辑器（录制按键模式）+
  预设模板（PUBG/MOBA/FPS）+ JSON 导入导出 + IndexedDB 持久化 +
  `~` 切换运行模式 + 按钮显示开关 + 一键清空 + 进入/退出 toast
- **全局快捷键**：F9-F12 默认绑定截图/录屏/旋转/静音，可在设置录制自定义
- **多设备群控**：多设备网格视图 + 聚焦切换 + GroupController 广播安全操作
- **AI 对话**：Anthropic + OpenAI 兼容协议，自定义 baseURL，/models 获取模型列表，流式输出
- **三栏布局**：左设备/设置，中投屏，右标签页，左右栏可折叠（claude.ai 风格按钮）
- **Toast 系统**：全局浮动提示，用于文件操作、映射模式切换等

## ⚠️ 待真机验证（本 session 新增，未真机跑过）

- WiFi 连接全链路（需 `npm run companion:dev` + 设备 `adb tcpip 5555`）
- 旋转按钮（改为 ADB shell settings，需验证各 APP 是否生效）
- 多设备群控网格视图 + 广播操作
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

## 文件结构

```
src/
├── adb/
│   ├── webusb-transport.ts   # WebUSB 连接（含重试逻辑）
│   ├── wifi-transport.ts     # WiFi 连接（WebSocket→TCP ADB）
│   └── transport.ts          # 接口定义
├── scrcpy/
│   ├── session.ts            # 投屏会话（旋转改为 ADB shell）
│   ├── adb-scrcpy-service.ts
│   ├── video-renderer.ts
│   ├── audio-player.ts
│   ├── control-bridge.ts
│   └── ...
├── keymap/
│   ├── types.ts
│   ├── keymap-engine.ts      # 含宽高比修正
│   ├── keymap-bridge.ts      # fpsMode 控制 Pointer Lock
│   └── presets.ts            # PUBG/MOBA/FPS 预设
├── hotkeys/
│   ├── types.ts              # HotkeyConfig + DEFAULT_HOTKEYS
│   ├── useHotkeys.ts         # 全局键盘监听 hook
│   └── HotkeySettings.tsx    # 录制式快捷键设置面板
├── group/
│   └── GroupController.ts    # 多设备广播安全操作
├── files/
│   └── file-service.ts       # ADB 文件操作（含 onProgress）
├── storage/
│   └── config-store.ts       # IndexedDB
├── components/
│   ├── AppLayout.tsx         # 三栏布局（折叠按钮 hover 显示）
│   ├── MirrorView.tsx
│   ├── MirrorToolbar.tsx
│   ├── KeymapEditor.tsx      # 录制按键 + 预设模板 + 清空
│   ├── KeymapOverlay.tsx     # fixed 定位 + ResizeObserver + transitionend
│   ├── FileTree.tsx          # 进度 toast
│   ├── WifiConnect.tsx       # 设备列表 + 手动输入
│   ├── GroupView.tsx         # 网格/聚焦视图
│   ├── AiChat.tsx            # AI 对话（多协议）
│   └── Toast.tsx             # 全局 toast 系统
└── main.tsx                  # 挂载 ToastContainer

server/
└── server.ts                 # Companion: /healthz /devices WebSocket ADB 代理
```

## ⚠️ 关键约束与经验

- **scrcpy 版本锁定 3.3.3**：等 @yume-chan 出 4.x options 才能升
- **Android 16 兼容**：v3.3.3 首个修复 SurfaceControl.createDisplay 崩溃
- **旋转改为 ADB shell**：`settings put system user_rotation N`，支持所有 APP
- **断开后重连**：`device.connect()` 可能抛 "Connection closed"，自动重试一次
- **KeymapOverlay 定位**：`position: fixed` + JS 同步 canvas rect + transitionend 监听
- **编辑模式鼠标穿透**：overlay `pointer-events:none`，只有 `.keymap-marker` 响应
- **Git remote 未配置**：推送用 `git push https://github.com/kirafishy/WebScrcpy.git main`
- **scrcpy-server.jar GPLv3**：不入库，`npm run fetch-server` 下载

## 启动

```bash
npm install
npm run fetch-server       # 下载 scrcpy-server v3.3.3
npm run dev                # Chrome/Edge，USB 连接设备
npm run companion:dev      # 启动 Companion（WiFi 连接需要）
npm test                   # 189 tests
npm run build              # tsc -b + vite
```
