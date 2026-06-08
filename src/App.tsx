import {
  Cable,
  FolderOpen,
  Fullscreen,
  Keyboard,
  MonitorSmartphone,
  Settings,
  VolumeX,
  Volume2,
  MessageSquare,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTheme } from './hooks/useTheme'
import { ThemeSelect } from './components/ThemeSelect'
import type { ReactNode, RefObject } from 'react'
import type { Adb } from '@yume-chan/adb'
import type { AdbConnection, AdbTransportService } from './adb/transport'
import type { ConnectionState, DeviceError, DeviceInfo } from './adb/types'
import { DeviceCard } from './components/DeviceCard'
import { DevicePicker } from './components/DevicePicker'
import { MirrorOptions } from './components/MirrorOptions'
import { MirrorToolbar } from './components/MirrorToolbar'
import { MirrorView } from './components/MirrorView'
import { AppLayout } from './components/AppLayout'
import { FileTree } from './components/FileTree'
import { KeymapEditor } from './components/KeymapEditor'
import { KeymapOverlay } from './components/KeymapOverlay'
import { AiChat, type AgentChatConfig } from './components/AiChat'
import type { AgentDeviceTarget } from './agent/device-agent-adapter'
import { GroupView } from './components/GroupView'
import { GroupController } from './group/GroupController'
import { KeymapBridge } from './keymap/keymap-bridge'
import type { KeymapScheme } from './keymap/types'
import { createFileService } from './files/file-service'
import { ScrcpySession } from './scrcpy/session'
import { SCRCPY_DEFAULT_OPTIONS, type ScrcpyStartOptions, type ScrcpyState } from './scrcpy/types'
import { createConfigStore, type ConfigStore } from './storage/config-store'
import { DEFAULT_HOTKEYS, type HotkeyConfig } from './hotkeys/types'
import { useHotkeys } from './hotkeys/useHotkeys'
import { HotkeySettings } from './hotkeys/HotkeySettings'
import { showToast } from './components/Toast'
import { mapErrorToDeviceError } from './adb/transport'
import './styles.css'

type AppProps = {
  deviceTransport?: AdbTransportService
  configStore?: ConfigStore
}

interface DeviceEntry {
  info: DeviceInfo
  state: ConnectionState
  connection: AdbConnection
}

interface EmptyStateProps {
  icon: typeof Cable
  title: string
  description: string
  action?: ReactNode
  compact?: boolean
}

const CONNECT_RETRY_DELAY_MS = 300

function EmptyState({ icon: Icon, title, description, action, compact }: EmptyStateProps) {
  return (
    <section className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      <span className="empty-state-icon" aria-hidden="true">
        <Icon size={compact ? 18 : 26} />
      </span>
      <div className="empty-state-copy">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action && <div className="empty-state-actions">{action}</div>}
    </section>
  )
}

export function App({ deviceTransport, configStore }: AppProps) {
  const { mode: themeMode, resolvedTheme, setMode: setThemeMode } = useTheme()
  const [devices, setDevices] = useState<Map<string, DeviceEntry>>(new Map())
  const [connecting, setConnecting] = useState(false)
  const [deviceError, setDeviceError] = useState<DeviceError | null>(null)
  const [mirrorSerial, setMirrorSerial] = useState<string | null>(null)
  const [scrcpyState, setScrcpyState] = useState<ScrcpyState>('idle')
  const [mirrorError, setMirrorError] = useState<string | null>(null)
  const [muted, setMuted] = useState(true)
  const [recording, setRecording] = useState(false)
  const [clipboardSync, setClipboardSync] = useState(true)
  const clipboardSyncRef = useRef(true)
  const [rightTab, setRightTab] = useState('files')
  const [rightOpen, setRightOpen] = useState(true)
  const [keymapScheme, setKeymapScheme] = useState<KeymapScheme>({ id: 'default', name: '默认', controls: [] })
  const [keymapMode, setKeymapMode] = useState(false)
  const [showKeymapOverlay, setShowKeymapOverlay] = useState(true)
  const [agentConfig, setAgentConfig] = useState<AgentChatConfig>(() => ({
    enabled: localStorage.getItem('ai-agent-enabled') === 'true',
    visionEnabled: localStorage.getItem('ai-agent-vision-enabled') === 'true',
    autoExecute: false,
    autoConfirmSafeActions: false,
    includeScreenTree: false,
  }))
  const [hotkeys, setHotkeys] = useState<HotkeyConfig>(() => {
    try { return JSON.parse(localStorage.getItem('hotkeys') ?? '') as HotkeyConfig } catch { return DEFAULT_HOTKEYS }
  })
  const [hotkeyRecording, setHotkeyRecording] = useState(false)
  const keymapBridgeRef = useRef<KeymapBridge | null>(null)
  const groupController = useRef(new GroupController())
  const [groupFocused, setGroupFocused] = useState<string | null>(null)
  const deviceCanvasRefs = useRef<Map<string, RefObject<HTMLCanvasElement | null>>>(new Map())
  function getDeviceCanvasRef(serial: string): RefObject<HTMLCanvasElement | null> {
    if (!deviceCanvasRefs.current.has(serial)) {
      deviceCanvasRefs.current.set(serial, { current: null })
    }
    return deviceCanvasRefs.current.get(serial)!
  }
  const [deviceOptions, setDeviceOptions] = useState<Map<string, Required<ScrcpyStartOptions>>>(new Map())
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sessionRef = useRef<ScrcpySession | null>(null)
  const lastMirrorParams = useRef<{ serial: string; options: Required<ScrcpyStartOptions> } | null>(null)
  // 惰性创建 ConfigStore（测试可注入 mock）
  const configStoreRef = useRef<ConfigStore | null>(configStore ?? null)

  useEffect(() => {
    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement;
      if (target && target.scrollTop > 0) {
        console.log(`[WebScrcpy Debug] 滚动被触发: className="${target.className || ''}" id="${target.id || ''}", scrollTop=${target.scrollTop}, scrollHeight=${target.scrollHeight}`);
      }
    };
    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, []);
  function getConfigStore(): ConfigStore {
    if (!configStoreRef.current) {
      configStoreRef.current = createConfigStore()
    }
    return configStoreRef.current
  }

  function getDeviceOptions(serial: string): Required<ScrcpyStartOptions> {
    return deviceOptions.get(serial) ?? SCRCPY_DEFAULT_OPTIONS
  }

  function setOptionsFor(serial: string, options: Required<ScrcpyStartOptions>) {
    setDeviceOptions((prev) => {
      const next = new Map(prev)
      next.set(serial, options)
      return next
    })
  }

  async function handleConnect() {
    if (!deviceTransport) return
    setConnecting(true)
    setDeviceError(null)
    try {
      const { connection, info } = await connectDeviceWithRetry(deviceTransport)
      const existing = devices.get(info.serial)
      if (existing) {
        await existing.connection.disconnect().catch((error) => console.warn('[断开旧连接失败]', error))
      }
      setDevices((prev) => {
        const next = new Map(prev)
        next.set(info.serial, { info, state: 'connected', connection })
        return next
      })
      connection.onDisconnect(() => {
        setDevices((prev) => {
          const next = new Map(prev)
          next.delete(info.serial)
          return next
        })
      })
      // 回填上次保存的投屏参数后自动开始投屏
      getConfigStore()
        .getDeviceConfig(info.serial)
        .then((saved) => {
          const options = saved?.options ?? SCRCPY_DEFAULT_OPTIONS
          if (saved) setOptionsFor(info.serial, saved.options)
          // 连接后自动投屏
          void handleStartMirror(info.serial, options, connection)
        })
        .catch((error) => {
          console.warn('[配置回填失败]', error)
          void handleStartMirror(info.serial, SCRCPY_DEFAULT_OPTIONS, connection)
        })
    } catch (error) {
      setDeviceError(mapErrorToDeviceError(error))
    } finally {
      setConnecting(false)
    }
  }

  async function handleDisconnect(serial: string) {
    if (mirrorSerial === serial) {
      await handleStopMirror()
    }
    // 必须真正关闭底层连接释放 WebUSB 设备，否则下次 requestDevice 会卡住
    const entry = devices.get(serial)
    if (entry) {
      await entry.connection.disconnect().catch((error) => console.warn('[断开失败]', error))
    }
    setDevices((prev) => {
      const next = new Map(prev)
      next.delete(serial)
      return next
    })
  }

  async function handleStartMirror(
    serial: string,
    options: Required<ScrcpyStartOptions>,
    connection?: AdbConnection,
  ) {
    const conn = connection ?? devices.get(serial)?.connection
    if (!conn) return
    const adb = conn.getAdb?.() as Adb | undefined
    if (!adb) {
      setMirrorError('无法获取 ADB 实例（连接不支持 getAdb）')
      setMirrorSerial(serial)
      setScrcpyState('error')
      return
    }

    lastMirrorParams.current = { serial, options }
    setMirrorSerial(serial)
    setScrcpyState('idle')
    setMirrorError(null)

    const session = new ScrcpySession(adb)
    session.onStateChange((s) => {
      setScrcpyState(s)
      // 投屏成功进入 streaming 时持久化本次参数 + 同步静音状态
      if (s === 'streaming') {
        session.setMuted(muted)
        getConfigStore()
          .saveDeviceConfig({ serial, options, updatedAt: Date.now() })
          .catch((error) => console.warn('[配置保存失败]', error))
        // 加载该设备已保存的按键映射方案
        getConfigStore()
          .getKeymaps(serial)
          .then((schemes) => {
            if (schemes.length) setKeymapScheme(schemes[0])
          })
          .catch((e) => console.warn('[加载按键映射失败]', e))
      }
    })
    sessionRef.current = session
    groupController.current.add(serial, session)

    // 设备剪贴板变化 → 写入浏览器剪贴板（受剪贴板同步开关控制）
    session.onDeviceClipboard((text) => {
      if (!clipboardSyncRef.current) return
      navigator.clipboard?.writeText(text).catch((e) => console.warn('[写浏览器剪贴板失败]', e))
    })
    // Ctrl+C / Ctrl+Shift+V 快捷键
    session.setClipboardShortcuts(
      () => handlePullClipboard(),
      () => handlePushClipboard(),
      (text) => {
        if (clipboardSyncRef.current) session.setDeviceClipboard(text, true)
      },
    )

    // 递归重试检测 Canvas 挂载
    let retries = 0
    const tryStart = () => {
      if (canvasRef.current) {
        session.start(canvasRef.current, options).catch((error) => {
          console.error('[投屏失败]', error)
          setMirrorError(formatError(error))
          setScrcpyState('error')
        })
      } else if (retries < 5) {
        retries++
        setTimeout(tryStart, 50)
      } else {
        setMirrorError('Canvas 未挂载（重试失败）')
        setScrcpyState('error')
      }
    }
    requestAnimationFrame(tryStart)
  }

  async function handleRetry() {
    const params = lastMirrorParams.current
    if (!params) return
    // 先停掉失败的 session 再重新启动
    if (sessionRef.current) {
      await sessionRef.current.stop().catch(() => {})
      sessionRef.current = null
    }
    await handleStartMirror(params.serial, params.options)
  }

  async function handleStopMirror() {
    if (sessionRef.current) {
      await sessionRef.current.stop()
      sessionRef.current = null
    }
    setMirrorSerial(null)
    setScrcpyState('idle')
    setMirrorError(null)
    setRecording(false)
  }

  function handleToggleMute() {
    const next = !muted
    setMuted(next)
    sessionRef.current?.setMuted(next)
  }

  function handleFullscreen() {
    canvasRef.current?.requestFullscreen?.().catch(() => {})
  }

  function handleToggleClipboardSync() {
    const next = !clipboardSync
    setClipboardSync(next)
    clipboardSyncRef.current = next
  }

  function updateAgentConfig(patch: Partial<AgentChatConfig>) {
    setAgentConfig((prev) => {
      const next = { ...prev, ...patch }
      localStorage.setItem('ai-agent-enabled', String(next.enabled))
      localStorage.setItem('ai-agent-vision-enabled', String(next.visionEnabled))
      return next
    })
  }

  // 取第一台支持 getAdb 的已连接设备创建文件服务
  const fileService = useMemo(() => {
    for (const entry of devices.values()) {
      const adb = entry.connection.getAdb?.()
      if (adb) return createFileService(adb as Parameters<typeof createFileService>[0])
    }
    return null
  }, [devices])

  // 拖拽文件到画面：.apk 安装，其余推送到 Download
  async function handleDropFiles(files: File[]) {
    if (!fileService) return
    for (const file of files) {
      try {
        if (file.name.toLowerCase().endsWith('.apk')) {
          const result = await fileService.install(file)
          console.info('[拖拽安装]', file.name, result)
        } else {
          await fileService.push(`/sdcard/Download/WebScrcpy/${file.name}`, file)
          console.info('[拖拽上传]', file.name)
        }
      } catch (e) {
        console.error('[拖拽处理失败]', file.name, e)
      }
    }
  }

  // 切换按键映射运行模式
  function toggleKeymapMode() {
    const session = sessionRef.current
    if (!session) return
    const next = !keymapMode
    setKeymapMode(next)
    session.setKeymapMode(next, keymapScheme.fpsMode ?? false)
    showToast(next ? '映射模式已开启（~ 退出）' : '映射模式已关闭')
    if (next) {
      const bridge = new KeymapBridge(keymapScheme, session)
      keymapBridgeRef.current = bridge
      if (canvasRef.current) bridge.attach(canvasRef.current)
    } else {
      keymapBridgeRef.current?.detach()
      keymapBridgeRef.current = null
    }
  }

  // `~`（Backquote）切换映射模式
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === 'Backquote' && mirrorSerial) {
        e.preventDefault()
        toggleKeymapMode()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // 刷新/关闭页面前释放 WebUSB 设备，避免下次连接卡死
  useEffect(() => {
    const devicesRef = { current: devices }
    const onUnload = () => {
      for (const entry of devicesRef.current.values()) {
        entry.connection.disconnect().catch(() => {})
      }
    }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [devices])

  // 持久化快捷键配置
  useEffect(() => { localStorage.setItem('hotkeys', JSON.stringify(hotkeys)) }, [hotkeys])

  // 全局快捷键
  useHotkeys(
    hotkeys,
    {
      onScreenshot: () => sessionRef.current?.captureScreenshot(),
      onToggleRecord: handleToggleRecord,
      onRotate: () => sessionRef.current?.rotateDevice(),
      onToggleMute: handleToggleMute,
    },
    scrcpyState === 'streaming' && !hotkeyRecording,
  )

  // 按键映射方案变更 → 持久化（按设备 serial）
  function handleKeymapChange(scheme: KeymapScheme) {
    setKeymapScheme(scheme)
    if (mirrorSerial) {
      getConfigStore()
        .saveKeymaps(mirrorSerial, [scheme])
        .catch((e) => console.warn('[保存按键映射失败]', e))
    }
  }

  // 拉取设备剪贴板：触发设备上报，onDeviceClipboard 回调会写入浏览器
  // scrcpy 没有"主动拉取"消息，设备剪贴板变化时自动经 clipboard 流上报。
  // 这里通过 Ctrl+C（已注入到设备）促使设备复制当前选中内容。
  function handlePullClipboard() {
    // 设备端剪贴板流是被动上报的；此按钮主要用于提示用户已监听。
    // 实际复制动作由设备端 Ctrl+C 完成，流会自动回调 onDeviceClipboard。
    console.info('[剪贴板] 已监听设备剪贴板，复制后自动同步到浏览器')
  }

  // 推送本机剪贴板到设备（并粘贴）
  async function handlePushClipboard() {
    try {
      const text = await navigator.clipboard.readText()
      sessionRef.current?.setDeviceClipboard(text, true)
    } catch (e) {
      console.warn('[读浏览器剪贴板失败]', e)
    }
  }

  function handleToggleRecord() {
    const session = sessionRef.current
    if (!session) return
    if (recording) {
      session.stopRecording().catch((e) => console.warn('[停止录屏失败]', e))
      setRecording(false)
    } else {
      session.startRecording()
      setRecording(session.isRecording())
    }
  }

  // Android keycode 常量
  const KEY_HOME = 3
  const KEY_BACK = 4
  const KEY_APP_SWITCH = 187
  const KEY_POWER = 26
  const KEY_VOLUME_UP = 24
  const KEY_VOLUME_DOWN = 25
  const KEY_MENU = 82

  const toolbar = (
    <MirrorToolbar
      onOpenScreen={() => sessionRef.current?.wakeAndResetVideo()}
      onCloseScreen={() => sessionRef.current?.setScreenPower(false)}
      onPower={() => sessionRef.current?.pressKey(KEY_POWER)}
      onVolumeUp={() => sessionRef.current?.pressKey(KEY_VOLUME_UP)}
      onVolumeDown={() => sessionRef.current?.pressKey(KEY_VOLUME_DOWN)}
      onAppSwitch={() => sessionRef.current?.pressKey(KEY_APP_SWITCH)}
      onHome={() => sessionRef.current?.pressKey(KEY_HOME)}
      onBack={() => sessionRef.current?.pressKey(KEY_BACK)}
      onMenu={() => sessionRef.current?.pressKey(KEY_MENU)}
      onRotate={() => sessionRef.current?.rotateDevice()}
      onScreenshot={() => sessionRef.current?.captureScreenshot()}
      onPullClipboard={handlePullClipboard}
      onPushClipboard={handlePushClipboard}
      recording={recording}
      onToggleRecord={handleToggleRecord}
    />
  )

  const brandRow = (
    <>
      <MonitorSmartphone aria-hidden="true" size={22} color="var(--primary)" />
      <h1 className="app-layout-brand-title">WebScrcpy</h1>
    </>
  )

  const left = (
    <div className="panel-left">
      <section className="device-section" aria-label="设备连接">
        <h2>
          <button type="button" className="left-activity-bar-item" aria-label="设备">
            <MonitorSmartphone size={14} aria-label="设备区块图标" />
          </button>
          <span>设备</span>
        </h2>
        {/* 连接设备：全宽蓝色按钮 */}
        <DevicePicker onConnect={handleConnect} connecting={connecting} error={deviceError} />
        <div className="device-list">
          {[...devices.entries()].map(([serial, entry]) => (
            <div key={serial} className="device-entry">
              <DeviceCard
                info={entry.info}
                state={entry.state}
                active={serial === mirrorSerial}
                options={serial === mirrorSerial ? getDeviceOptions(serial) : undefined}
                onDisconnect={() => handleDisconnect(serial)}
              />
              {entry.state === 'connected' && (
                <MirrorOptions
                  options={getDeviceOptions(serial)}
                  onChange={(opts) => setOptionsFor(serial, opts)}
                />
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="settings-section" aria-label="设置">
        <h2>
          <button type="button" className="left-activity-bar-item" aria-label="设置">
            <Settings size={14} aria-hidden="true" />
          </button>
          <span>设置</span>
        </h2>
        <ThemeSelect mode={themeMode} onChange={setThemeMode} />
        <label className="setting-toggle">
          <input type="checkbox" checked={clipboardSync} onChange={handleToggleClipboardSync} />
          剪贴板同步（设备↔电脑）
        </label>
        <h3 className="settings-subtitle">AI Agent</h3>
        <label className="setting-toggle">
          <input
            type="checkbox"
            checked={agentConfig.enabled}
            onChange={(e) => updateAgentConfig({ enabled: e.target.checked })}
          />
          启用 Agent 控制
        </label>
        <label className="setting-toggle">
          <input
            type="checkbox"
            checked={agentConfig.visionEnabled}
            onChange={(e) => updateAgentConfig({ visionEnabled: e.target.checked })}
          />
          当前模型支持图像输入
        </label>
        <label className="setting-toggle">
          <input
            type="checkbox"
            checked={agentConfig.autoExecute}
            onChange={(e) => updateAgentConfig({ autoExecute: e.target.checked })}
          />
          自动执行
        </label>
        <label className="setting-toggle">
          <input
            type="checkbox"
            checked={agentConfig.autoConfirmSafeActions}
            disabled={!agentConfig.autoExecute}
            onChange={(e) => updateAgentConfig({ autoConfirmSafeActions: e.target.checked })}
          />
          自动确认普通确认动作
        </label>
        <label className="setting-toggle">
          <input
            type="checkbox"
            checked={agentConfig.includeScreenTree}
            onChange={(e) => updateAgentConfig({ includeScreenTree: e.target.checked })}
          />
          发送脱敏控件文本上下文
        </label>
        <h3 className="settings-subtitle">快捷键</h3>
        <HotkeySettings hotkeys={hotkeys} onChange={setHotkeys} onRecordingChange={setHotkeyRecording} />
      </section>

      {mirrorSerial && scrcpyState === 'streaming' && (
        <section className="mirror-controls" aria-label="投屏控制">
          <h2>
            <button type="button" className="left-activity-bar-item" aria-label="投屏控制">
              <Fullscreen size={14} aria-hidden="true" />
            </button>
            <span>投屏控制</span>
          </h2>
          <div className="mirror-controls-btns">
            <button type="button" onClick={handleFullscreen} className="btn-fullscreen">
              <Fullscreen size={15} aria-hidden="true" /> 全屏
            </button>
            <button type="button" onClick={handleToggleMute} className="btn-mute">
              {muted ? <><Volume2 size={15} aria-hidden="true" /> 取消静音</> : <><VolumeX size={15} aria-hidden="true" /> 静音</>}
            </button>
          </div>
        </section>
      )}
    </div>
  )

  const deviceEntries = [...devices.entries()]
  const isMultiDevice = deviceEntries.length > 1
  const currentMirrorEntry = mirrorSerial ? devices.get(mirrorSerial) : undefined
  const agentDeviceTarget: AgentDeviceTarget | undefined = !isMultiDevice && mirrorSerial && scrcpyState === 'streaming' && canvasRef.current && sessionRef.current && currentMirrorEntry
    ? {
        serial: mirrorSerial,
        label: currentMirrorEntry.info.model,
        session: sessionRef.current,
        canvas: canvasRef.current,
        connection: currentMirrorEntry.connection,
      }
    : undefined
  const agentTargetUnavailableReason = isMultiDevice ? '请选择当前投屏设备。' : '连接并开始投屏后可用。'

  const center = isMultiDevice ? (
    <GroupView
      devices={deviceEntries.map(([serial, entry]) => ({
        serial,
        label: entry.info.model,
        canvasRef: getDeviceCanvasRef(serial),
      }))}
      focused={groupFocused}
      onFocus={setGroupFocused}
    />
  ) : mirrorSerial ? (
    <MirrorView
      scrcpyState={scrcpyState}
      error={mirrorError}
      onRetry={handleRetry}
      onDropFiles={handleDropFiles}
      toolbar={toolbar}
      overlay={
        showKeymapOverlay && (keymapScheme.controls.length > 0 || rightTab === 'keymap') && (
          <KeymapOverlay
            controls={keymapScheme.controls}
            editing={rightTab === 'keymap' && !keymapMode}
            canvasRef={canvasRef}
            onMove={(id, x, y) =>
              handleKeymapChange({
                ...keymapScheme,
                controls: keymapScheme.controls.map((c) => (c.id === id ? { ...c, x, y } : c)),
              })
            }
          />
        )
      }
      canvasRef={canvasRef}
    />
  ) : (
    <EmptyState
      icon={Cable}
      title="连接设备后开始投屏"
      description="通过 WebUSB 连接 Android 设备，WebScrcpy 会自动启动投屏并加载上次参数。"
    />
  )

  function handleTabClick(key: string) {
    if (rightOpen && rightTab === key) {
      setRightOpen(false)
    } else {
      setRightTab(key)
      setRightOpen(true)
    }
  }

  const right = (
    <div className="right-layout-container">
      {rightOpen && (
        <div className="right-panel-body">
          <div className="right-panel-header">
            <h3>{rightTab === 'files' ? '文件浏览器' : rightTab === 'ai' ? 'AI 助手' : '按键映射'}</h3>
            <button
              type="button"
              className="app-layout-toggle app-layout-toggle--right-inside"
              onClick={() => setRightOpen(false)}
              title="折叠右栏"
              aria-label="折叠右栏"
            >
              <PanelCollapseIcon side="right" />
            </button>
          </div>
          <div className={`right-panel-content${rightTab === 'ai' ? ' right-panel-content--ai' : ''}`}>
            {rightTab === 'files' && (
              fileService ? (
                <FileTree service={fileService} rootPath="/sdcard/" />
              ) : (
                <EmptyState
                  icon={FolderOpen}
                  title="暂无文件会话"
                  description="连接设备后可浏览 /sdcard/、上传文件或安装 APK。"
                  compact
                />
              )
            )}
            {rightTab === 'ai' && (
              <AiChat
                agentDeviceTarget={agentDeviceTarget}
                agentTargetUnavailableReason={agentTargetUnavailableReason}
                scrcpyState={scrcpyState}
                agentConfig={agentConfig}
              />
            )}
            {rightTab === 'keymap' && (
              mirrorSerial ? (
                <div className="keymap-tab">
                  <div className="keymap-hero">
                    <div className="keymap-hero-copy">
                      <h4>按键映射工作台</h4>
                      <p className="keymap-hint">
                        {keymapMode ? '映射运行中，按 ~ 立即退出当前方案。' : '编辑模式下可直接拖动画面标记，完成后按 ~ 进入映射。'}
                      </p>
                    </div>
                    <span className={`keymap-mode-badge${keymapMode ? ' keymap-mode-badge--active' : ''}`}>
                      {keymapMode ? '运行中' : '编辑中'}
                    </span>
                  </div>
                  <div className="keymap-status-grid">
                    <article className="keymap-status-card">
                      <span className="keymap-status-label">当前控件</span>
                      <strong>{keymapScheme.controls.length}</strong>
                      <p>{keymapScheme.controls.length ? '已添加映射节点，可继续调整布局。' : '还没有控件，先从下方快速添加开始。'}</p>
                    </article>
                    <article className="keymap-status-card">
                      <span className="keymap-status-label">画面标记</span>
                      <strong>{showKeymapOverlay ? '已显示' : '已隐藏'}</strong>
                      <label className="setting-toggle keymap-overlay-toggle">
                        <input
                          type="checkbox"
                          checked={showKeymapOverlay}
                          onChange={(e) => setShowKeymapOverlay(e.target.checked)}
                        />
                        按钮显示（画面上显示映射控件标记）
                      </label>
                    </article>
                  </div>
                  <KeymapEditor scheme={keymapScheme} onChange={handleKeymapChange} />
                </div>
              ) : (
                <EmptyState
                  icon={Keyboard}
                  title="等待投屏画面"
                  description="开始投屏后，在画面上拖动控件位置并按 ~ 进入映射模式。"
                  compact
                />
              )
            )}
          </div>
        </div>
      )}
      <div className="right-activity-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={rightOpen && rightTab === 'files'}
          className={`activity-bar-item${rightOpen && rightTab === 'files' ? ' activity-bar-item--active' : ''}`}
          onClick={() => handleTabClick('files')}
          title="文件浏览器"
        >
          <FolderOpen size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={rightOpen && rightTab === 'ai'}
          className={`activity-bar-item${rightOpen && rightTab === 'ai' ? ' activity-bar-item--active' : ''}`}
          onClick={() => handleTabClick('ai')}
          title="AI 助手"
        >
          <MessageSquare size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={rightOpen && rightTab === 'keymap'}
          className={`activity-bar-item${rightOpen && rightTab === 'keymap' ? ' activity-bar-item--active' : ''}`}
          onClick={() => handleTabClick('keymap')}
          title="按键映射"
        >
          <Keyboard size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  )

  return (
    <AppLayout
      brandRow={brandRow}
      themeMode={themeMode}
      resolvedTheme={resolvedTheme}
      left={left}
      center={center}
      right={right}
      rightOpen={rightOpen}
      onRightOpenChange={setRightOpen}
    />
  )
}

async function connectDeviceWithRetry(deviceTransport: AdbTransportService): Promise<{ connection: AdbConnection; info: DeviceInfo }> {
  try {
    return await connectDeviceOnce(deviceTransport)
  } catch (error) {
    if (!shouldRetryClosedConnection(error)) {
      throw error
    }
    await wait(CONNECT_RETRY_DELAY_MS)
    return connectDeviceOnce(deviceTransport)
  }
}

async function connectDeviceOnce(deviceTransport: AdbTransportService): Promise<{ connection: AdbConnection; info: DeviceInfo }> {
  const connection = await deviceTransport.requestDevice()
  try {
    const info = await connection.getDeviceInfo()
    return { connection, info }
  } catch (error) {
    await connection.disconnect().catch(() => {})
    throw error
  }
}

function shouldRetryClosedConnection(error: unknown): boolean {
  return error instanceof Error && error.message.toLowerCase().includes('connection closed unexpectedly')
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`
  }
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}

function PanelCollapseIcon({ side }: { side: 'left' | 'right' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <line x1="9" y1="3" x2="9" y2="21" opacity={side === 'left' ? '1' : '0.3'} />
      <line x1="15" y1="3" x2="15" y2="21" opacity={side === 'right' ? '1' : '0.3'} />
    </svg>
  )
}
