# HANDOFF.md — 最新 Session 交接

## 当前状态

Scrcpy 全链路投屏核心实现完成。87 个测试通过，build 成功。

## 已完成

- 项目骨架（React + Vite + Companion Service）
- WebUSB/WebADB 设备连接（传输层 + 状态管理 + UI）
- Scrcpy 投屏全链路：推送 server.jar → 启动 → 视频流 WebCodecs 解码 → Canvas 渲染 → 鼠标/键盘/滚轮控制转发
- App 集成：设备连接 → 开始投屏 → MirrorView → 停止

## 文件结构

```
src/scrcpy/
├── types.ts                    # 接口定义
├── server-binary.ts            # Server jar 加载
├── adb-scrcpy-service.ts       # 核心服务（状态机）
├── start-scrcpy-real.ts        # @yume-chan/adb-scrcpy 真实实现
├── video-renderer.ts           # WebCodecs + Canvas 渲染
├── input-mapper.ts             # 坐标转换 + 按键映射
├── keycode-map.ts              # DOM code → Android keycode
├── control-bridge.ts           # DOM 事件 → ScrcpyController
└── session.ts                  # 组合编排类

src/components/
├── MirrorView.tsx              # 投屏 canvas 组件
├── DeviceCard.tsx              # 设备卡片（含"开始投屏"按钮）
└── DevicePicker.tsx            # 连接按钮
```

## 下一步

1. **获取真实 scrcpy-server.jar** — 放入 `public/scrcpy-server.jar`，完成端到端验证
2. **真实设备测试** — Chrome + USB + Android 设备完整流程验证
3. **UI 打磨** — MirrorView 全屏支持、loading 动画、错误重试
4. **音频支持** — 启用 scrcpy audio stream + WebCodecs audio decoder
5. **多设备管理** — GroupController 广播控制

## 死路 / 注意事项

- jsdom 无 VideoDecoder/Canvas，视频渲染测试只能验证状态管理逻辑
- `public/scrcpy-server.jar` 需要从 scrcpy release 手动下载（v2.x 对应 AdbScrcpyOptions2_1）
- Git remote 未配置，推送用 `git push https://github.com/kirafishy/WebScrcpy.git main`
