# Companion Helper 方案（历史方案 / 未来路线图候选）

## 当前权威状态

本文档记录的是 2026-06-06 曾经形成的 Companion Helper 方案，以及未来如果重新启动无线连接方向时可以参考的安全边界和产品心智。它不再是当前 main 分支的实现计划、当前架构组成或当前验收范围。

当前版本只承诺 USB / WebUSB / WebADB 投屏主线。无线 ADB、Companion Helper、ADB proxy、本机 `adb devices` 扫描、LAN 访问和后台任务已经从当前设计中移出，仅作为未来路线图候选保留。

## 历史方案摘要

WebScrcpy 保持浏览器优先：USB 投屏、基础控制和文件管理优先在浏览器中直接完成。历史 Companion 方案曾设想不做常驻服务、系统 daemon、托盘后台或桌面主应用，而是作为需要 WiFi ADB、本机 `adb devices` 扫描等本地能力时才按需启动的轻量本地助手。

曾经考虑的产品方案是：**浏览器触发下载 + 一次性启动说明**。

## 当前主线原则

1. **浏览器是主入口**：用户首先打开 WebScrcpy 网页。
2. **USB 投屏不依赖 Companion**：通过 WebUSB/WebADB 直接连接设备，保持零后端使用路径。
3. **无线连接不属于当前版本**：页面当前不暴露 WiFi ADB 或 Companion 检查入口。
4. **Companion 不作为当前运行依赖**：`npm run companion:dev` 仅用于维护者调试历史原型，不是用户路径。
5. **LAN 和后台任务不进入当前主线**：未来如果需要，必须单独做架构决策。

## 未来如重启无线方向时的参考流程

### USB 投屏流程（当前有效）

```text
打开 WebScrcpy 网页
↓
插入开启 USB 调试的 Android 设备
↓
浏览器授权 WebUSB
↓
自动开始投屏
```

该流程不需要 Companion。

### WiFi ADB 流程（未来候选，当前不实现）

```text
打开 WebScrcpy 网页
↓
进入未来重新设计后的 WiFi ADB 功能
↓
页面检测本地 Helper 健康状态
↓
如果 Helper 未在线，显示下载和启动说明
↓
用户下载 WebScrcpy Companion Helper
↓
用户显式启动 Companion Helper
↓
回到浏览器重新检测
↓
Helper 在线后执行设备扫描和 ADB proxy 连接
```

该流程只是未来候选，不代表当前版本支持。

## 未来前端提示文案参考

如果未来重启 Companion，可参考以下文案方向。

未检测到 Companion 时：

```text
WiFi ADB 需要启动本地连接助手。
USB 投屏无需助手，可直接使用。

1. 下载 WebScrcpy Companion Helper
2. 双击运行，保持窗口打开
3. 回到本页面点击“重新检测”
```

按钮参考：

```text
[下载本地连接助手]
[重新检测]
```

检测成功后：

```text
本地连接助手：已启动
可用能力：WiFi ADB、本机设备扫描
```

避免使用“Companion Service 常驻”“后台服务”“daemon”等让用户误解为常驻服务的措辞。

## 未来 Companion Helper 行为规格参考

### 默认启动

未来候选命令：

```bash
webscrcpy-companion
```

默认配置参考：

```text
host = 127.0.0.1
port = 8081
openBrowser = false
mode = on-demand helper
```

启动输出参考：

```text
WebScrcpy Companion Helper 已启动
地址：http://127.0.0.1:8081
请保持此窗口打开；使用完成后可直接关闭
```

### 生命周期

如果未来实现，Companion Helper 可以先采用“用户关闭即退出”的最小实现；后续可增加空闲自动退出，但不能转向常驻服务心智。

状态机参考：

```text
starting → ready → active → idle → exiting
```

- `ready`：已启动，等待浏览器请求。
- `active`：存在设备扫描、ADB proxy WebSocket 或其他本地任务。
- `idle`：无活跃任务。
- `exiting`：用户关闭窗口或未来空闲超时退出。

### HTTP / WebSocket 能力参考

未来候选接口：

```text
GET /healthz
GET /devices
POST /adb-proxy-sessions
WS /adb-proxy/:sessionId
```

如果未来实现，不建议长期使用裸 query 形式：

```text
/adb-proxy?host=...&port=...
```

更推荐先创建一次性 session，再建立 WebSocket：

```text
POST /adb-proxy-sessions { host, port }
↓
返回 { sessionId, wsUrl }
↓
WS /adb-proxy/:sessionId
```

## 安全边界参考

未来重启时的最低要求：

- 默认只绑定 `127.0.0.1`。
- `/adb-proxy` 只接受显式创建的一次性 session。
- 校验请求来源，避免任意网页滥用本地 Helper。
- 不默认暴露 LAN 访问。
- 不执行破坏性 ADB 操作的自动广播。

后续如果引入 LAN 访问，必须作为单独架构决策处理，且默认关闭。

## 开发入口与用户入口区分

维护者仍可使用：

```bash
npm run companion:dev
```

但它只用于调试历史 Companion 原型或未来候选实现，不属于当前用户路径，也不代表无线连接当前可用。

未来如果重新启用用户路径，应优先使用发布产物：

```text
WebScrcpy Companion Helper 可执行文件
```

## 未来探索方向

### 方向一：重新定义产品边界

- 重新确认 browser-first 是否仍是最高优先级。
- 明确 Companion 是否只是按需 Helper，而不是 service、daemon 或桌面主应用。
- 明确当前用户是否真的需要 WiFi ADB，而不是先强化 USB 主线。

### 方向二：重新定义安全模型

- 用户授权方式。
- 本地端口暴露范围。
- Web origin 校验。
- ADB proxy session 生命周期。
- 错误恢复与退出策略。

### 方向三：重新定义验收标准

- Windows/macOS/Linux 分发验证。
- Android 版本兼容。
- `adb tcpip` 风险提示。
- 真机端到端连接、断线恢复和投屏验证。

## 当前明确不做

当前主线明确不做：

- WiFi ADB 当前入口。
- Companion 当前运行依赖。
- ADB proxy 当前接线。
- 系统服务 / daemon。
- 开机自启。
- 默认托盘常驻。
- Electron/Tauri 桌面主应用。
- 浏览器扩展 + Native Messaging。
- 默认 LAN 监听。

这些能力如果未来需要，必须重新评估是否破坏 browser-first 原则。
