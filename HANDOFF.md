# HANDOFF.md — 最新 Session 交接

## 当前状态

Scrcpy 投屏 + 四项增强完成。真机投屏已验证成功（OnePlus PKX110 /
Android 16，Chrome + USB）。控制增强、UI 打磨、配置持久化、音频投屏
均已编码完成。131 个测试通过，build 成功。

## 已完成

- 项目骨架（React + Vite + Companion Service）
- WebUSB/WebADB 设备连接（传输层 + 状态管理 + UI）
- Scrcpy 投屏全链路：推送 → 启动 → WebCodecs 解码 → Canvas 渲染 → 控制
- scrcpy server 下载脚本（npm run fetch-server，v3.3.3）
- 真机端到端验证通过（核心投屏）
- **控制增强**：鼠标左/中/右键区分（触控/Home/Back）、修饰键组合、文本输入
- **UI 打磨**：loading spinner、错误重试、全屏、投屏参数面板（MirrorOptions）
- **配置持久化**：IndexedDB（src/storage/config-store.ts），按 serial 记忆参数
- **音频投屏**：自研 WebCodecsAudioPlayer（Opus 解码 + Web Audio 播放 + 静音）

## ⚠️ 本阶段新增功能待真机验证

已编码 + 单测通过，但尚未真机端到端验证：右键返回/中键 Home/修饰键组合/
文本输入、loading/重试/全屏/参数面板、重连参数回填、**音频**（风险最高，
Opus 假定 48kHz/2ch，实际不符需调 audio-player.ts；默认静音需手动取消）。

## 文件结构

```
src/scrcpy/
├── types.ts                    # 接口定义
├── server-binary.ts            # Server jar 加载
├── adb-scrcpy-service.ts       # 核心服务（状态机）
├── start-scrcpy-real.ts        # @yume-chan/adb-scrcpy 真实实现
├── video-renderer.ts           # 官方 WebCodecs 解码器封装（Web Worker）
├── input-mapper.ts             # 坐标转换 + 按键映射
├── keycode-map.ts              # DOM code → Android keycode
├── control-bridge.ts           # DOM 事件 → ScrcpyController
└── session.ts                  # 组合编排类

scripts/
└── fetch-server.ts             # 下载 scrcpy-server 到 public/

src/components/
├── MirrorView.tsx              # 投屏 canvas 组件（含错误展示）
├── DeviceCard.tsx              # 设备卡片（含"开始投屏"按钮）
└── DevicePicker.tsx            # 连接按钮
```

## ⚠️ 关键约束：scrcpy 版本被 Tango 客户端锁定

- **客户端协议上限 = 3.3**。`@yume-chan/scrcpy` 内置 options 类最高到
  `AdbScrcpyOptions3_3`，server 与客户端协议必须精确匹配。
- 当前使用 **scrcpy server v3.3.3**（首个修复 Android 16
  `SurfaceControl.createDisplay` 崩溃的 3.3.x 版本）。
- `start-scrcpy-real.ts` 显式传 `version: "3.3.3"`（默认 "3.3" 不够精确，
  会被 server 版本校验拒绝）。fetch-server 脚本 SERVER_VERSION 同步为 3.3.3。
- **scrcpy 官方已发布到 4.0（2026-05）**，但 4.0 是新协议，Tango 暂不支持。
  待 `@yume-chan/scrcpy` 出 `AdbScrcpyOptions4_x` 后才能升级。

## 下一步候选

1. **控制坐标映射验证** — 真机点击/滑动精度（3.x metadata 不返回尺寸，
   分辨率由解码器 sizeChanged 异步填充，control-bridge 当前用默认 1080x1920
   兜底，需用解码后真实尺寸更新）
2. **UI 打磨** — MirrorView 全屏、loading 动画、错误重试按钮
3. **音频支持** — 启用 scrcpy audio stream + WebCodecs audio decoder
4. **H.265 / 编码器选择** — 当前固定 H.264，OnePlus 用 c2.qti.avc.encoder
5. **多设备管理** — GroupController 广播控制

## 死路 / 注意事项

- jsdom 无 VideoDecoder/Canvas，视频渲染测试只能验证状态管理逻辑
- 视频渲染必须用官方 @yume-chan/scrcpy-decoder-webcodecs，
  不要手写 EncodedVideoChunk（scrcpy 输出 Annex-B，与 avcC description 冲突）
- 必须消费 client.output（server 日志流），否则背压会阻塞 ADB 连接（Socket closed）
- `public/scrcpy-server.jar` 为 GPLv3 二进制，gitignore 不入库，用 npm run fetch-server 下载
- Git remote 未配置，推送用 `git push https://github.com/kirafishy/WebScrcpy.git main`
