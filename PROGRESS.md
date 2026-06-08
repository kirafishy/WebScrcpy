# WebScrcpy 进度记录

## 2026-06-04: 项目设计文档

- 完成核心架构设计 (`docs/architecture.md`)
- 完成产品需求文档 (`docs/requirements.md`)
- 完成安全模型设计 (`docs/security.md`)
- 完成许可策略 (`docs/licensing.md`)
- 创建 ADR: Browser-first Scrcpy 架构决策
- 创建 ADR: 双重许可策略决策
- 创建项目骨架设计和实施计划

## 2026-06-04: 工程骨架实施

按 `docs/plans/2026-06-04-project-scaffold.md` 完成全部 7 个 Task：

- 初始化 React + TypeScript + Vite 前端工具链
- 实现 Companion Service 健康检查核心 (TDD)
- 实现 Companion HTTP 服务 /healthz 端点 (TDD)
- 实现前端 Companion 状态检查客户端 (TDD)
- 实现前端应用壳（项目状态页 + Companion 连接检查）(TDD)
- 更新 README 为真实运行命令
- 修复 TypeScript 类型检查问题（CSS 声明、mock 类型、moduleResolution）
- 添加 CLAUDE.md 项目指引
- 完善 .gitignore（node_modules/、dist/）
- 全量验证通过（7 tests pass, build success）
- 推送至 GitHub main 分支

### 架构决策

- `tsconfig.node.json` 改用 `module: ESNext` + `moduleResolution: Bundler`，避免 NodeNext 要求 `.js` 扩展名与 Vitest 的 TypeScript 导入不兼容。

## 2026-06-04: WebUSB/WebADB 设备连接

完成设备连接基础架构（全部 TDD）：

- 安装 @yume-chan/adb 生态依赖（adb、adb-daemon-webusb、adb-credential-web）
- 定义 ADB 传输接口（AdbTransportService、AdbConnection）和类型（DeviceInfo、ConnectionState、DeviceError）
- 实现 mapErrorToDeviceError 错误映射
- 实现 DeviceSession 类：状态机管理单设备生命周期（connect/disconnect/外部断连）
- 实现 Zustand 多设备状态管理（createDeviceStore factory pattern）
- 实现 DevicePicker 组件（连接按钮 + loading + 错误展示）
- 实现 DeviceCard 组件（设备信息 + 连接状态 + 断开按钮）
- 实现 WebUSB 兼容性检查（checkWebUsbSupport）
- 实现断连检测（registerDisconnectHandler）和页面卸载清理（cleanupAllSessions）
- App.tsx 集成设备连接区域
- 全量验证通过（36 tests, 11 files, build success）

### 架构决策

- 依赖注入实现可测试性：所有浏览器 API（WebUSB）通过接口抽象，业务逻辑层只依赖接口
- Factory pattern 用于 Zustand store，便于测试注入 mock transport
- usePageUnload 使用 EventTarget 接口而非 USB 全局类型，避免非浏览器环境类型缺失

## 2026-06-04: Scrcpy 全链路投屏实现

完成 Scrcpy 投屏核心链路（全部 TDD，10 个 Task）：

- 安装 @yume-chan/scrcpy、@yume-chan/adb-scrcpy、@yume-chan/scrcpy-decoder-webcodecs 依赖
- 定义 Scrcpy 服务接口和类型（ScrcpyState、ScrcpyServiceInterface、VideoRenderer 等）
- 暴露 AdbConnection.getAdb() 供 scrcpy 层使用
- 实现 fetchServerBinary() 从 public/ 加载 scrcpy-server.jar
- 实现 AdbScrcpyService 核心：状态机 idle→pushing→starting→streaming，依赖注入 fetchBinary/startScrcpy
- 实现 startScrcpyReal：真实 @yume-chan/adb-scrcpy 封装（pushServer + start + stream adapt + controller adapt）
- 实现 WebCodecsVideoRenderer：VideoDecoder 配置 + Canvas 2D 渲染 + 分辨率自适应
- 实现 input-mapper：鼠标坐标转换（canvas→device）+ DOM code→Android keycode 映射
- 实现 keycode-map：完整 DOM KeyboardEvent.code → Android keycode 对照表
- 实现 ControlBridge：DOM 事件（mouse/wheel/keyboard）→ ScrcpyController 注入
- 实现 MirrorView React 组件：canvas + 状态 overlay + 停止按钮
- 实现 ScrcpySession 组合类：编排 service + renderer + control bridge 完整生命周期
- App.tsx 集成投屏流程：连接设备→开始投屏→MirrorView→停止回到设备列表
- DeviceCard 添加"开始投屏"按钮
- 全量验证通过（87 tests, 18 files, build success）

### 架构决策

- ScrcpyService 与 AdbConnection 分离：scrcpy 层作为独立 service 接收 Adb 实例，不扩展连接接口
- 依赖注入保证可测试性：AdbScrcpyService 注入 fetchBinary 和 startScrcpy 函数
- ControlBridge 纯 DOM 事件绑定：attach/detach 模式，detach 时完全移除事件监听
- Session 组合模式：ScrcpySession 编排 service + renderer + bridge，单一入口管理完整生命周期
- 视频流使用 AsyncIterable：createVideoIterable 适配 ReadableStream 到 for-await-of 消费模式

## 2026-06-04: 真机投屏调试与 Android 16 兼容

真机（OnePlus PKX110 / Android 16）端到端调试，投屏成功。逐层定位并修复三个根因：

1. **协议版本不匹配** — 客户端 AdbScrcpyOptions2_1（版本 "2.1"）与下载的
   server v2.3 不符，server 启动时版本校验失败立即退出。
2. **手写解码格式冲突** — scrcpy 输出 Annex-B H.264 码流，手写代码却给
   VideoDecoder 配了 avcC description，格式互斥导致解码全失败黑屏。
   改用官方 @yume-chan/scrcpy-decoder-webcodecs（WebCodecsVideoDecoder +
   BitmapVideoFrameRenderer，Web Worker 解码）。
3. **Android 16 API 移除** — scrcpy v2.3 用的 SurfaceControl.createDisplay
   在 Android 16 被移除，server 崩溃。升级 server 到 v3.3.3（首个修复版本），
   客户端改用 AdbScrcpyOptions3_3。

诊断手段改进：移除 .catch(()=>{}) 静默吞错，改为打印 console + 界面展示；
消费 client.output（server 日志流），这既是排查 server 崩溃的唯一途径，
也避免未消费 stream 背压阻塞 ADB 连接（Socket closed）。

### 架构决策

- **scrcpy 版本锁定 3.3.3**：受 Tango 客户端约束，`@yume-chan/scrcpy` 内置
  协议上限为 3.3（AdbScrcpyOptions3_3）。server 与客户端协议须精确匹配。
  官方 scrcpy 已到 4.0（2026-05），但需等 Tango 支持新协议才能升级。
- **不手写视频解码**：统一用官方解码器，正确处理 Annex-B 解析、codec 配置、
  渲染与硬件加速，避免重复造轮子踩格式坑。
- **错误必须可见**：投屏链路任何阶段失败都要暴露到 console 和界面，
  server 日志流必须消费。

## 2026-06-04: 增强阶段（控制 + UI + 持久化 + 音频）

真机投屏成功后的四项增强，由易到难，全部 TDD：

### 模块一：控制增强
- input-mapper 新增 computeMetaState：从 KeyboardEvent 修饰键计算 AndroidKeyEventMeta 位掩码
- control-bridge 鼠标按键区分：左键触控、中键 Home、右键 Back（contextmenu preventDefault）
- 键盘修饰键组合（Ctrl/Shift/Alt），可打印字符走 injectText、功能键走 keycode

### 模块二：UI 打磨
- MirrorView loading spinner（CSS）、错误重试按钮、全屏按钮
- 新增 MirrorOptions 组件：分辨率/帧率/码率选择
- App 接线 options 透传 + handleRetry 复用上次参数

### 模块三：配置持久化
- 新增 src/storage/config-store.ts：封装 idb（库 webscrcpy / store deviceConfigs / keyPath serial）
- App 连接后回填上次参数，streaming 时保存
- fake-indexeddb 跑真实 idb 逻辑测试

### 模块四：音频投屏（自研解码器）
- start-scrcpy-real 启用 Opus 音频流，必须消费避免背压
- 新增 audio-player.ts：WebCodecsAudioPlayer（AudioDecoder opus 48kHz/2ch + AudioContext 播放队列 + GainNode 静音）
- session 编排音频，MirrorView 静音按钮（默认静音，符合自动播放策略）

131 tests pass, build success。

### 架构决策
- **不接入 Zustand store**：App 用 useState，store 仅测试用（架构分裂沿用）。
  配置持久化新建独立 IndexedDB 模块，不动现有状态管理。
- **音频自研解码器**：官方 @yume-chan/scrcpy-decoder-webcodecs 无音频解码器，
  用 WebCodecs AudioDecoder + Web Audio API 自研。Opus 48kHz/2ch（scrcpy 固定约定）。
- **默认静音**：浏览器自动播放策略要求 user-gesture，取消静音时 AudioContext.resume。

## 2026-06-04: 侧边工具栏 + 锁屏黑屏修复

### 锁屏黑屏修复
真机从锁屏状态投屏一直黑屏（能点击但无画面）。根因：视频缺关键帧——
锁屏时编码器不产关键帧，解锁后 server 不补发，解码器拿不到首个 I 帧。
- 扩展控制器：setScreenPower / backOrScreenOn / resetVideo
- 「打开屏幕」按钮 = backOrScreenOn 唤醒 + resetVideo 请求关键帧（双管齐下）
- 启动选项加 powerOn: true

### 侧边工具栏（MirrorToolbar）
投屏右侧竖向 9 键：打开屏幕、关闭屏幕、电源、音量±、切换应用、HOME、后退、截图。
- session 新增 pressKey/setScreenPower/wakeAndResetVideo/captureScreenshot
- 截图走前端 canvas.toBlob 下载 PNG（无需 server 配合）
- 硬件键经 injectKeycode down+up（Home=3/Back=4/AppSwitch=187/Power=26/Vol=24,25）

### 同期修复（前次遗留）
- 左键点击无效：injectTouch 的 buttons 字段须置 AndroidMotionEventButton.Primary
  （DOWN/MOVE），否则 Android 忽略触控事件
- 断开后卡"连接中"：handleDisconnect 须调 connection.disconnect() 释放 WebUSB
- 触控坐标用解码器真实分辨率（sizeChanged）替代兜底 1080x1920

145 tests pass, build success。

## 2026-06-04: 三栏布局 + 文件管理 + 剪贴板 + 录屏

QtScrcpy 全量蓝图推进，一次 UI 重构 + 四项功能，全部 TDD：

### 模块一：三栏布局
- 新增 AppLayout（grid 320/1fr/360，窄屏降级）+ Tabs（受控标签页）
- App 从单列+全屏切换重构为三栏并存：左设备/中投屏/右标签页（文件/AI预留）
- 投屏不再整页替换，可边投屏边操作

### 模块二：剪贴板同步
- ScrcpyControllerInterface 加 setClipboard；消费 client.clipboard 流
- session onDeviceClipboard（设备→浏览器）/ setDeviceClipboard（浏览器→设备）
- control-bridge 拦截 Ctrl+C / Ctrl+Shift+V；工具栏拉取/推送按钮

### 模块三：文件管理树
- 新增 src/files/file-service.ts：list/pull/push/remove/install（封装 adb.sync + shell）
- FileTree 组件：导航式浏览、下载、删除（确认）、上传、APK 安装
- 右栏标签1 接线，取首台已连接设备创建 FileService

### 模块四：录屏
- 新增 recorder.ts：canvas.captureStream + MediaRecorder 录 webm
- audio-player 暴露 getMediaStream 混入音轨
- session startRecording/stopRecording，工具栏录制按钮

169 tests pass, build success。

### 架构决策
- **三栏并存替代全屏切换**：投屏与设备管理/文件操作同屏，提升多任务效率。
- **文件 stream 兼容**：File.stream() 不可用时回退 arrayBuffer（测试环境）。
- **录屏音频用原始流**：MediaStreamDestination 接在 gain 后，静音不影响录制内容。
- **浏览器 API 守卫**：MediaRecorder/AudioDecoder/captureStream 全部 typeof 守卫降级，保证测试与不支持环境不崩。

## 2026-06-04: 交互补齐 + 按键映射子系统

### 模块一：交互补齐
- injectTouch 加 pointerId（多指铺路）+ rotateDevice
- 拖拽文件/APK 到画面：.apk 自动安装，其余推送 Download
- 工具栏加菜单(82)/旋转屏幕按钮

### 模块二：按键映射（点击 + 摇杆 + FPS）
- keymap-engine 纯逻辑引擎：tap 固定坐标、joystick 方向合矢量、fps 相对位移
- keymap-bridge：DOM→引擎→注入（× 分辨率 + pointerId），FPS 用 Pointer Lock
- session getController/getResolution/setKeymapMode
- KeymapEditor（增删/JSON 导入导出）+ KeymapOverlay（可拖动控件标记）
- config-store DB v2 加 keymaps store，按 serial 持久化
- ~ 切换映射运行模式

187 tests pass, build success。

### 架构决策
- **多指通过 pointerId**：injectTouch 加可选 pointerId，每个映射控件分配独立 id，
  实现游戏所需的多点同时触控。
- **映射引擎纯逻辑**：不碰 DOM，TouchSink 注入下游，便于完整单测覆盖。
- **映射模式 detach 常规鼠标**：setKeymapMode 切换 control-bridge 与 keymap-bridge，
  避免事件冲突。FPS 视角用 Pointer Lock 捕获相对移动。
- **坐标 0..1 相对值**：适配不同分辨率设备，注入时 × 实际宽高。

## 2026-06-04: 真机反馈修复 + UI 配置增强

### 真机反馈修复
- 左键点击无效：injectTouch buttons 须置 Primary
- 断开卡"连接中"：handleDisconnect 须调 connection.disconnect()
- 锁屏黑屏：powerOn + backOrScreenOn + resetVideo（缺关键帧）
- 按键映射按钮空白：全局 button 白字 + 白底 → 补 color
- 工具栏图标偏小：40→52px / 20→28px
- 拖拽失效（HTML 被浏览器打开）：drag 事件绑到整个 mirror-view，始终 preventDefault
- 电脑→手机粘贴免快捷键：control-bridge 监听原生 paste 事件，普通 Ctrl+V 直传

### UI 配置增强
- 剪贴板同步开关（默认开，左栏设置区，ref 在回调读最新值双向 gate）
- 左右栏可折叠（AppLayout chevron 按钮 + grid 列宽归零）
- 文件树隐藏文件开关（默认关，过滤 . 开头，Eye/EyeOff 切换）
- 文件列表 Download/DCIM/Pictures 置顶

189 tests pass, build success。

### 文档
- HANDOFF / README 更新为真实功能状态（脱离"工程骨架阶段"描述）

## 2026-06-06: Companion Helper 按需启动方案文档

### 架构决策
- 采用 **浏览器触发下载 + 一次性启动说明** 作为 Companion 用户路径：浏览器仍是 WebScrcpy 主入口，USB 投屏不依赖 Companion；只有 WiFi ADB、本机 `adb devices` 扫描等增强能力需要提示用户下载并启动本地连接助手。
- Companion 定位从 **Service/daemon** 收敛为 **Helper**：不做开机自启、不注册系统服务、不默认托盘常驻、不作为桌面主应用，默认只监听 `127.0.0.1`。
- `npm run companion:dev` 保留为开发态入口，不作为用户使用路径；用户路径后续应是 WebScrcpy Companion Helper 可执行文件。

### 文档
- 新增 `COMPANION.md`，记录 Companion Helper 的原则、用户流程、前端文案、生命周期、安全边界和分阶段落地。
- README 同步说明 USB 投屏无需 Companion，WiFi ADB 等增强能力按需启动 Companion Helper。
- HANDOFF / CLAUDE / feature-list 同步 Companion Helper 方案和剩余任务。

## 2026-06-07: 范围调整 — 无线连接与 Companion 降级为未来路线图

### 架构决策
- 当前版本范围收敛为 USB / WebUSB / WebADB 投屏主线；无线 ADB、设备扫描、Companion Helper、ADB proxy、LAN 访问和后台任务不再作为当前架构、近期待接线或验收范围。
- App 当前 UI 不再暴露无线连接入口和 Companion 状态检查，避免用户误以为 WiFi ADB 或 Companion 链路当前可用。
- 保留 `WifiConnect`、`WifiAdbTransport`、Companion health/server 代码和 `companion:*` npm scripts，作为历史原型或未来评估素材；是否删除或重启需另开任务重新评估。

### 文档
- README / HANDOFF / CLAUDE / COMPANION / feature-list 统一把无线连接与 Companion 降级为未来路线图候选。
- PROGRESS 旧记录保持历史事实，不倒改 2026-06-04 Companion 健康检查和 2026-06-06 Companion Helper 方案记录。

## 2026-06-07: 主题设置迁移到设置区下拉菜单

### 完成内容
- 新增 `ThemeSelect` 组件，将主题入口从顶部品牌栏循环按钮迁移到左侧“设置”区块下拉菜单。
- 新用户默认主题改为 Unity；合法旧偏好 `unity` / `light` / `dark` / `follow` 继续保留，非法 `localStorage.themeMode` 回退到 Unity。
- `useTheme` 新增 `setMode` 直接设置 API，继续统一负责 `localStorage`、`document.documentElement.dataset.theme` 和 `dataset.themeMode`。
- 退役 `ThemeSwitch` 组件、旧按钮测试和 `.theme-switch` 样式，避免顶部按钮与设置下拉形成双入口。
- `npm test` 脚本排除 `.claude/**`，避免临时 worktree 中的历史测试污染当前项目验证。

### 架构决策
- 主题状态 owner 仍为 `useTheme`；`ThemeSelect` 只做 UI，不直接写 storage 或 DOM。
- App 只组合 hook 与组件，避免在大型 `App.tsx` 内内联主题选项和转换逻辑。
- “默认 Unity”定义为没有本地偏好的新用户默认 Unity，不覆盖已有合法用户偏好。

### 验证
- `npm test` 通过（33 files / 207 tests）。
- `npm run build` 通过。

## 2026-06-08: Unity shell 布局清理

### 完成内容
- 删除 Unity 顶部 `unity-metrics` 运行指标条和 `runtimeMetrics` 渲染数据。
- 删除 Unity 顶部右上角 `unity-top-actions` 按钮组，右栏折叠入口回归右栏自身 header 的 `折叠右栏` 按钮。
- 将 Unity 左栏折叠按钮迁移到 `unity-brand` 品牌区，避免左栏失去显式折叠入口。
- 调整 Unity CSS grid：中栏和右栏使用 `grid-row: 1 / 3` 向上扩展，占住原顶部中/右区域；左栏仍保留在品牌行下方，footer 保持底部行。
- 清理 `unity-metrics`、`unity-metric`、`unity-top-actions`、`unity-metric-boot`、`unity-signal-text` 等退役样式，并新增样式回归测试锁定。

### 架构决策
- 右栏折叠的 canonical UI owner 是右栏业务 header，不再由 Unity 顶部全局 actions 重复承载。
- Unity 顶栏只保留左列品牌和左栏折叠控制；中栏/右栏不再被顶部指标条占位。

### 验证
- `npm test -- src/App.test.tsx tests/styles.test.ts` 通过（2 files / 8 tests）。
- `npm test` 通过（33 files / 208 tests）。
- `npm run build` 通过。

## 2026-06-08: Unity 主题折叠与视觉清理

### 完成内容
- 删除 Unity 底部 `unity-footer` 状态栏，Unity shell 不再预留底部 34px 行。
- 删除 `unity-chip`，顶部品牌区不再显示额外 UNITY 标签。
- 将 `unity-mark` 从文字 `WS` 替换为 `lucide-react` 的设备图标，统一为其它主题同源图标风格。
- 修复 Unity 左栏收缩后 `unity-brand` 跟随左列宽度归零的问题：折叠态保留 58px 品牌列，只隐藏标识和标题内容。
- 修复 Unity 左栏收缩后顶部折叠按钮消失的问题：按钮常驻品牌区，展开入口仍由中栏外侧按钮负责。
- 补充组件与 CSS 回归测试，锁定退役 DOM/class 和折叠后的品牌按钮行为。

### 架构决策
- Unity 顶部品牌区只保留品牌标识、品牌标题和左栏折叠控制，不再承载 footer/chip 类状态信息，避免 shell 装饰挤占主工作区。
- 左栏折叠后的展开行为继续沿用 `app-layout-toggle--left-outside`，顶部品牌按钮只负责折叠，避免两个同名展开按钮造成可访问性歧义。

### 验证
- `npm test -- src/App.test.tsx tests/styles.test.ts` 通过（2 files / 8 tests）。
- `npm test` 通过（33 files / 208 tests；jsdom 输出 navigation/toBlob 未实现提示，但退出码为 0）。
- `npm run build` 通过。

## 2026-06-08: Unity 左栏区块图标折叠态修复

### 完成内容
- 在左侧“设备”区块标题前新增 `MonitorSmartphone` 图标，与“设置”标题图标风格对齐。
- 调整 Unity 左栏区块标题为 flex 行布局，保证标题图标与文字在展开态稳定对齐。
- 修复 Unity 左栏折叠态展示：设备、设置和投屏控制区块只保留标题图标，隐藏区块正文和标题文字，避免 58px 窄列里挤出按钮与表单。
- 补充 `App.test.tsx` 与 `tests/styles.test.ts` 回归测试，覆盖设备区块图标存在、折叠后图标保留、区块正文隐藏 CSS。

### 架构决策
- 折叠态只通过 Unity shell CSS 控制显示密度，不改动设备连接、主题设置或投屏控制业务组件 owner。
- 左栏 58px 窄列继续作为 Unity shell 的 collapsed rail；区块标题图标是该 rail 的唯一可见信息层。

### 验证
- 先运行 `npm test -- src/App.test.tsx tests/styles.test.ts` 观察新增测试失败（缺少设备区块图标与折叠态 CSS），再完成最小实现后通过（2 files / 9 tests）。
- `npm test` 通过（33 files / 209 tests；jsdom 输出 navigation/toBlob 未实现提示，但退出码为 0）。
- `npm run build` 通过。

## 2026-06-08: Unity 左右栏折叠交互修复

### 完成内容
- 移除 Unity 折叠态中栏外侧 `Unity 展开左栏` 按钮，左栏收起后不再暴露该可访问性名称。
- 将左栏收起后的设备、设置、投屏控制图标变成可点击的 activity bar 风格按钮，点击任一可见按钮即可展开左栏。
- 右栏收起后不再渲染额外 `展开右栏` 浮动按钮，完整保留 `right-activity-bar` 作为展开入口。
- 修复 Unity 右栏收起态 padding 裁切问题，为 `right-activity-bar` 增加 `box-sizing: border-box`，并在右栏收起时归零容器 padding。

### 架构决策
- 左栏展开折叠状态仍由 `AppLayout` 统一拥有；业务区块只提供图标按钮语义，避免设备/设置组件直接管理 layout 状态。
- 右栏展开 owner 继续是 `right-activity-bar` 的 tab 点击逻辑，不再保留重复的外侧展开按钮。

### 验证
- 先运行 `npm test -- src/App.test.tsx tests/styles.test.ts` 观察新增测试失败（旧 `Unity 展开左栏` / `展开右栏` 仍存在，左栏 rail 样式缺失），再完成最小实现后通过（2 files / 11 tests）。
- `npm test` 通过（33 files / 211 tests；jsdom 输出 navigation/toBlob 未实现提示，但退出码为 0）。
- `npm run build` 通过。

## 2026-06-08: README 项目介绍与过期文件审阅

### 完成内容
- 重写 `README.md`，按“项目名 / 这是什么 / 怎么跑 / 用了什么”结构说明 WebScrcpy 的真实定位、运行步骤、技术栈和主要功能。
- 明确当前项目不是 Python / Unity2.ai 项目，不存在 `requirements.txt`、`main.py` 或 `UNITY2_API_KEY` 运行路径。
- 根据引用关系和现有权威文档盘点可移除候选文件，区分高置信度历史原型、风险较高候选和建议保留文件。
- 保守处理：本次只记录可移除候选，不直接删除任何历史原型或未来路线图素材。

### 架构决策
- README 继续以 USB / WebUSB / WebADB 为当前主线，不把 Companion、WiFi ADB、ADB proxy 或 Unity2.ai 写成当前能力。
- `COMPANION.md` 保留为历史方案 / 未来路线图候选参考，不在 README 中误导为当前依赖。

### 验证
- 已读取 `package.json`、`src/main.tsx`、`src/App.tsx`、`src/ai/ai-provider-client.ts`、`feature-list.json`、`HANDOFF.md`、`COMPANION.md` 和 git 跟踪文件清单。
- 已复读 `README.md`，确认包含项目名、这是什么、怎么跑、用了什么、主要功能、当前不支持内容和可移除候选清单。

## 2026-06-08: README Cloudflare Pages 一键部署入口

### 完成内容
- 在 `README.md` 标题下方新增 Cloudflare Pages 一键部署按钮。
- 补充 Cloudflare Pages 构建配置提示：Framework preset 使用 `Vite`，Build command 使用 `npm run fetch-server && npm run build`，输出目录为 `dist`。

### 验证
- 已复读 `README.md` 顶部内容，确认部署按钮和 Pages 配置提示存在。

## 2026-06-08: Agent 触控坐标修复

### 完成内容
- 将 Agent `tap` / `swipe` 从 `adb shell input tap/swipe` 切换为 Scrcpy control `injectTouch`。
- Agent `swipe` 保留 `durationMs` 语义，通过分段 `move` 事件在指定时长内插值到目标点。
- Agent 坐标统一为“模型返回截图像素坐标 → 当前视频分辨率坐标 → Scrcpy control 注入”，不再读取 `wm size` 作为触控坐标来源。
- 删除 Agent 触控路径中不再使用的 `wm size` 解析和 shell input 构造引用。
- 补充 `DeviceAgentAdapter` 回归测试，锁定 tap/swipe 不再调用 `wm size` 或 `input tap/swipe`，而是注入 down/move/up touch 事件，并验证 `durationMs` 会延迟 swipe 完成。

### 架构决策
- Agent 触控坐标 owner 收敛到 Scrcpy 视频/control 坐标系，与人工鼠标点击路径保持同源，避免 `canvas` 截图、视频分辨率和 ADB `wm size` 三套坐标互相漂移。
- ADB shell 仍保留给 `open_url` 和 `launch` 等系统命令；触控类动作不再使用 shell input fallback。

### 验证
- 先运行 `npx vitest run src/agent/device-agent-adapter.test.ts` 观察新增测试失败，确认旧实现仍调用 `wm size` / `input tap/swipe`。
- `npx vitest run --exclude ".claude/**" src/agent/device-agent-adapter.test.ts` 通过（1 file / 8 tests）。
- `npm test` 通过（43 files / 268 tests；jsdom 输出 navigation/toBlob 未实现提示，但退出码为 0）。
- `npm run build` 通过。
- 待真机复测：Agent 点击/滑动在 Unity 主题与普通主题下的命中精度。

## 2026-06-08: Agent 完成后 packageName 报错修复

### 完成内容
- 修复 Agent 连续任务执行后，模型下一轮返回缺少 `packageName` 的 `launch` action 时冒泡为全局错误的问题。
- `AgentRunner` 现在会把“JSON 可解析但 action 参数无效”的模型输出转换为 `take_over` 提案，记录错误原因并停止自动执行循环。
- 保留 `launch.packageName` 必填校验；打开 APP 仍必须使用稳定 packageName，不能把空字符串或显示名直接当 packageName。
- 补充 `AgentRunner` 回归测试，复现“已执行一步后模型返回空 packageName launch”的连续任务场景。

### 架构决策
- action 参数合法性仍由 `action-validation.ts` 统一拥有；runner 只负责把模型无效输出从系统错误降级为人工接管边界，不放宽 launch contract。
- 无效 action 不执行、不自动修补、不猜 packageName，避免 Agent 在错误目标 APP 上继续操作。

### 验证
- 先运行 `npx vitest run --exclude ".claude/**" src/agent/agent-runner.test.ts` 观察新增测试失败，确认旧行为返回 `error`。
- 修复后 `npx vitest run --exclude ".claude/**" src/agent/agent-runner.test.ts` 通过（1 file / 16 tests）。
