# HANDOFF.md — 最新 Session 交接

## 当前状态

WebScrcpy 已是功能较完整的浏览器投屏工具。核心投屏 + 控制 + 工具栏在真机
（OnePlus PKX110 / Android 16，Chrome + USB）验证通过。**189 个测试通过，build 成功。**

最近一次提交：`6a368b3 feat: 剪贴板同步开关、栏折叠、隐藏文件开关、常用目录置顶`

## 已完成功能（对照 docs/requirements.md 蓝图）

- **连接**：WebUSB/WebADB（@yume-chan/adb 生态），连接即自动投屏
- **投屏**：H.264 + 官方 WebCodecs 解码（Web Worker）+ Canvas 渲染，画面等比撑满
- **音频**：自研 WebCodecsAudioPlayer（Opus 48kHz/2ch），默认静音
- **控制**：鼠标左键触控/右键 Back/中键 Home、滚轮、键盘修饰键组合、文本输入
- **侧边工具栏**：打开/关闭屏幕、电源、音量±、切换应用、Home、Back、菜单、
  旋转屏幕、截图、剪贴板拉取/推送、录屏
- **剪贴板**：双向同步（设备→PC 自动 + PC→设备原生 Ctrl+V），可在设置开关
- **文件管理**：浏览 /sdcard/、上传/下载/删除/APK 安装、隐藏文件开关、
  常用目录（Download/DCIM/Pictures）置顶
- **录屏**：MediaRecorder 录画面 + 音频，下载 webm
- **拖拽上传**：拖文件/APK 到画面，.apk 自动安装，其余推送 Download
- **按键映射**：点击/摇杆/FPS 视角引擎 + 可视化编辑器 + JSON 导入导出 +
  IndexedDB 持久化 + `~` 切换运行模式（多指经 pointerId，FPS 用 Pointer Lock）
- **三栏布局**：左设备/设置、中投屏、右标签页（文件/AI预留/按键映射），左右栏可折叠
- **持久化**：IndexedDB（设备投屏参数 + 按键映射方案，按 serial）

## ⚠️ 待真机验证（编码+单测完成，未真机跑过）

- 按键映射全链路：放控件 → 拖动调位 → `~` 进映射 → WASD 摇杆 + 技能键 +
  鼠标 FPS 视角 → JSON 导出导入 → 重连后方案保留（FPS 视角需 HTTPS/localhost）
- 拖拽上传/安装、旋转/Menu、隐藏文件、目录置顶、栏折叠、剪贴板同步开关

## 剩余未做（蓝图）

1. **多设备群控**：多设备并发 + 网格/聚焦视图 + GroupController 广播（最大未做项）
2. **WiFi 无线连接**：需完善 Companion Service 接 TCP ADB（当前仅 USB）
3. **AI 对话**：右栏标签2 已占位
4. **大文件分块进度**：文件上传/下载当前无进度条、队列、重试
5. **全局快捷键自定义**：截图/录屏/旋转等暂只有按钮，无可配置快捷键
6. **按键映射模板库**：PUBG/和平精英等预设

## 文件结构

```
src/scrcpy/
├── types.ts                # 接口定义（ScrcpyControllerInterface 含 pointerId/rotateDevice/setClipboard）
├── server-binary.ts        # Server jar 加载
├── adb-scrcpy-service.ts   # 核心服务（状态机 + video/audio/clipboard 流）
├── start-scrcpy-real.ts    # @yume-chan/adb-scrcpy 真实封装（控制器适配器）
├── video-renderer.ts       # 官方 WebCodecs 解码器封装（Web Worker）
├── audio-player.ts         # 自研 Opus 解码播放（含 getMediaStream 供录屏）
├── recorder.ts             # ScreenRecorder（captureStream + MediaRecorder）
├── input-mapper.ts         # 坐标转换 + computeMetaState 修饰键
├── keycode-map.ts          # DOM code → Android keycode
├── control-bridge.ts       # DOM 事件 → 控制器（含剪贴板快捷键 + 原生 paste）
└── session.ts              # 组合编排（投屏/控制/音频/录屏/剪贴板/按键映射）

src/keymap/
├── types.ts                # KeymapControl/KeymapScheme/TouchSink
├── keymap-engine.ts        # 纯逻辑引擎（tap/joystick/fps）
└── keymap-bridge.ts        # DOM → 引擎 → 注入（Pointer Lock）

src/files/
└── file-service.ts         # ADB 文件操作（list/pull/push/remove/install，目录置顶）

src/storage/
└── config-store.ts         # IndexedDB（DB v2：deviceConfigs + keymaps）

src/components/
├── AppLayout.tsx           # 三栏布局（可折叠左右栏）
├── Tabs.tsx                # 受控标签页
├── MirrorView.tsx          # 投屏 canvas（拖拽上传 + keymap overlay slot）
├── MirrorToolbar.tsx       # 侧边工具栏
├── MirrorOptions.tsx       # 投屏参数面板
├── DeviceCard/DevicePicker # 设备连接
├── FileTree.tsx            # 文件管理树
├── KeymapEditor.tsx        # 按键映射编辑器
└── KeymapOverlay.tsx       # 画面控件标记

scripts/fetch-server.ts     # 下载 scrcpy-server v3.3.3 到 public/
```

## ⚠️ 关键约束与经验（勿重复踩坑）

- **scrcpy 版本锁定 3.3.3**：`@yume-chan/scrcpy` 协议上限 AdbScrcpyOptions3_3。
  server 与客户端协议须精确匹配，`start-scrcpy-real.ts` 显式传 `version: "3.3.3"`。
  官方 scrcpy 已到 4.0，但需等 Tango 出 4.x options 才能升。
- **Android 16 兼容**：v3.3.3 是首个修复 SurfaceControl.createDisplay 崩溃的版本。
- **视频解码用官方库**：不要手写 EncodedVideoChunk（scrcpy 输出 Annex-B，
  与 avcC description 冲突会黑屏）。用 @yume-chan/scrcpy-decoder-webcodecs。
- **所有流必须消费**：video/audio/clipboard/output 流不消费会背压阻塞 ADB（Socket closed）。
- **injectTouch 的 buttons 必须置 Primary**（DOWN/MOVE），否则 Android 忽略触控。
- **断开必须调 connection.disconnect()** 释放 WebUSB，否则下次连接卡死。
- **音频自研**：官方解码器无音频，用 WebCodecs AudioDecoder。默认静音（自动播放策略）。
- **浏览器 API 守卫**：VideoDecoder/AudioDecoder/MediaRecorder/captureStream/
  Pointer Lock/clipboard 全部 typeof 守卫降级，保证测试与不支持环境不崩。
- **剪贴板/Pointer Lock 需安全上下文**（localhost 或 HTTPS）。
- **Git remote 未配置**：推送用 `git push https://github.com/kirafishy/WebScrcpy.git main`。
- **scrcpy-server.jar 为 GPLv3**：gitignore 不入库，`npm run fetch-server` 下载。

## 启动

```bash
npm install
npm run fetch-server   # 下载 scrcpy-server v3.3.3 到 public/
npm run dev            # Chrome/Edge 打开，USB 连接已开 USB 调试的设备
npm test               # 189 tests
npm run build          # tsc -b + vite
```
