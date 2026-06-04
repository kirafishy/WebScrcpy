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
