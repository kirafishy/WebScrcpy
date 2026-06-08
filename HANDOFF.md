# HANDOFF.md — 最新 Session 交接

## 当前状态

WebScrcpy 当前版本范围继续收敛为 USB / WebUSB / WebADB 主线。无线连接、Companion Helper、ADB proxy、本机 `adb devices` 扫描、LAN 访问和后台任务不属于当前版本可用功能、当前架构或近期待接线范围；这些内容仅作为未来路线图候选保留。

最近完成：Unity 左右栏折叠交互修复。左栏折叠后不再显示 `Unity 展开左栏` 外侧按钮，设备/设置/投屏控制的可见图标按钮均可展开左栏；右栏折叠后不再显示额外 `展开右栏` 浮动按钮，完整保留 `right-activity-bar` 作为展开入口。

最近提交：`f3c292c merge: 合入 Unity 主题设置修复`

## 已完成功能（当前版本范围）

- **连接**：WebUSB/WebADB（@yume-chan/adb 生态），连接即自动投屏
- **投屏**：H.264 + WebCodecs + Canvas，画面等比撑满
- **音频**：自研 WebCodecs AudioPlayer（Opus 48kHz/2ch），默认静音
- **控制**：鼠标触控、键盘、滚轮、剪贴板双向同步
- **侧边工具栏**：电源/音量/Home/Back/旋转（系统级）/截图/录屏/剪贴板
- **文件管理**：浏览/上传/下载/删除/APK 安装，进度 toast，隐藏文件，常用目录置顶
- **录屏**：MediaRecorder 录画面+音频，下载 webm
- **拖拽上传**：拖文件/APK，.apk 自动安装
- **按键映射**：tap/joystick/FPS 引擎 + 可视化编辑器（录制按键模式）+ 预设模板（PUBG/MOBA/FPS）+ JSON 导入导出 + IndexedDB 持久化 + `~` 切换运行模式 + 按钮显示开关 + 一键清空 + 进入/退出 toast
- **全局快捷键**：F9-F12 默认绑定截图/录屏/旋转/静音，可在设置录制自定义
- **多设备群控（部分完成）**：GroupView 网格/聚焦视图和 GroupController 骨架已完成；多设备同时投屏与广播操作 UI 仍需完整接线
- **AI 对话**：Anthropic + OpenAI 兼容协议，自定义 baseURL，/models 获取模型列表，流式输出
- **三栏布局**：左设备/设置，中投屏，右标签页，左右栏可折叠（claude.ai 风格按钮）
- **主题设置**：默认 Unity 主题；左侧“设置”区块提供下拉菜单，可切换 Unity / 白天 / 黑夜 / 跟随系统；Unity shell 已移除顶部运行指标、底部状态栏、Unity chip 和顶部全局 actions，中栏和右栏向上扩展；左栏收缩后品牌区保留 58px 控制列，顶部折叠按钮保持显示；左栏折叠后区块图标按钮可展开，右栏折叠后完整保留 `right-activity-bar`
- **Toast 系统**：全局浮动提示，用于文件操作、映射模式切换等

## 本次变更重点

- `src/components/AppLayout.tsx`
  - Unity 主题下不再渲染中栏外侧 `Unity 展开左栏` 按钮。
  - Unity 主题下不再渲染中栏外侧 `展开右栏` 按钮，右栏展开交给 `right-activity-bar`。
  - 左栏折叠时，点击左栏 rail 可统一展开左栏。
- `src/App.tsx`
  - 设备、设置、投屏控制标题图标改为 `left-activity-bar-item` 按钮。
  - 展开态保留标题文字；折叠态只显示按钮图标。
- `src/styles.css`
  - 左栏折叠按钮采用右栏 activity bar 的 36px 方形、8px 圆角、边框与 hover 风格。
  - 右栏折叠态归零右栏 padding，`right-activity-bar` 使用 `box-sizing: border-box`，避免 52px 折叠列裁切。
- `src/App.test.tsx` / `tests/styles.test.ts`
  - 按 TDD 先补失败回归测试，再实现最小修复。
  - 覆盖左栏折叠图标点击展开、移除旧 Unity 展开 aria、右栏 activity bar 展开入口、折叠按钮样式。
- `README.md` / `PROGRESS.md` / `feature-list.json`
  - 同步记录本次 Unity 折叠交互修复和验证结果。

## 验证结果

- RED：`npm test -- src/App.test.tsx tests/styles.test.ts` 失败，旧 `Unity 展开左栏` / `展开右栏` 仍存在，左栏 rail 样式缺失。
- GREEN：`npm test -- src/App.test.tsx tests/styles.test.ts` 通过（2 files / 11 tests）。
- `npm test` 通过（33 files / 211 tests；jsdom 输出 navigation/toBlob 未实现提示，但退出码为 0）。
- `npm run build` 通过。

## ⚠️ 待真机验证（当前版本范围）

- 旋转按钮（改为 ADB shell settings，需验证各 APP 是否生效）
- 多设备群控完整接线 + 网格视图 + 广播操作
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

## 未来路线图候选（非当前版本范围）

- **无线连接 / WiFi ADB**：当前 UI 不暴露无线连接入口，不承诺 WiFi ADB 链路可用。
- **Companion Helper / Companion Service**：当前不作为运行依赖、当前架构组件或近期待接线任务。
- **ADB proxy / 本机设备扫描**：`/adb-proxy`、`/adb-proxy-sessions`、本机 `adb devices` 扫描不纳入当前验收。
- **LAN 访问 / 后台任务 / 常驻服务**：当前不做；未来如需要必须单独重新设计安全模型、授权方式、连接生命周期和验收标准。

仓库中可能仍保留 `WifiConnect`、`WifiAdbTransport`、Companion health/server 等早期原型代码，以及 `companion:*` npm scripts。这些内容仅作为历史实现或未来评估素材，不代表当前支持。

## 关键约束与经验

- **scrcpy 版本锁定 3.3.3**：等 @yume-chan 出 4.x options 才能升
- **Android 16 兼容**：v3.3.3 首个修复 SurfaceControl.createDisplay 崩溃
- **旋转改为 ADB shell**：`settings put system user_rotation N`，支持所有 APP
- **断开后重连**：`device.connect()` 可能抛 "Connection closed"，自动重试一次
- **KeymapOverlay 定位**：`position: fixed` + JS 同步 canvas rect + transitionend 监听
- **编辑模式鼠标穿透**：overlay `pointer-events:none`，只有 `.keymap-marker` 响应
- **Git remote 未配置**：推送用 `git push https://github.com/kirafishy/WebScrcpy.git main`
- **scrcpy-server.jar GPLv3**：不入库，`npm run fetch-server` 下载
- **Vitest 范围**：`npm test` 排除 `.claude/**`，避免临时 worktree 中的历史测试污染当前仓库验证
- **启动脚本**：当前项目没有 `init.ps1` / `init.sh`，以 `npm test` 和 `npm run build` 作为基础验证入口

## 启动

```bash
npm install
npm run fetch-server       # 下载 scrcpy-server v3.3.3
npm run dev                # Chrome/Edge，USB 连接设备
npm test                   # 全量测试（排除 .claude/** 临时 worktree）
npm run build              # tsc -b + vite
```

维护者调试未接线 Companion 原型时仍可使用 `npm run companion:dev`，但它不是当前主运行路径，也不代表无线连接当前可用。
