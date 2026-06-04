import { Activity, MonitorSmartphone, Server } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Adb } from '@yume-chan/adb'
import type { AdbConnection, AdbTransportService } from './adb/transport'
import type { ConnectionState, DeviceError, DeviceInfo } from './adb/types'
import { checkCompanionHealth, type CompanionHealthStatus } from './app/companionHealth'
import { DeviceCard } from './components/DeviceCard'
import { DevicePicker } from './components/DevicePicker'
import { MirrorView } from './components/MirrorView'
import { ScrcpySession } from './scrcpy/session'
import type { ScrcpyState } from './scrcpy/types'
import './styles.css'

type AppProps = {
  checkHealth?: typeof checkCompanionHealth
  deviceTransport?: AdbTransportService
}

interface DeviceEntry {
  info: DeviceInfo
  state: ConnectionState
  connection: AdbConnection
}

export function App({ checkHealth = checkCompanionHealth, deviceTransport }: AppProps) {
  const [health, setHealth] = useState<CompanionHealthStatus | null>(null)
  const [checking, setChecking] = useState(false)
  const [devices, setDevices] = useState<Map<string, DeviceEntry>>(new Map())
  const [connecting, setConnecting] = useState(false)
  const [deviceError, setDeviceError] = useState<DeviceError | null>(null)
  const [mirrorSerial, setMirrorSerial] = useState<string | null>(null)
  const [scrcpyState, setScrcpyState] = useState<ScrcpyState>('idle')
  const [mirrorError, setMirrorError] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sessionRef = useRef<ScrcpySession | null>(null)

  async function handleCheckCompanion() {
    setChecking(true)
    try {
      setHealth(await checkHealth())
    } finally {
      setChecking(false)
    }
  }

  async function handleConnect() {
    if (!deviceTransport) return
    setConnecting(true)
    setDeviceError(null)
    try {
      const connection = await deviceTransport.requestDevice()
      const info = await connection.getDeviceInfo()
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
    } catch (error) {
      setDeviceError(error as DeviceError)
    } finally {
      setConnecting(false)
    }
  }

  async function handleDisconnect(serial: string) {
    if (mirrorSerial === serial) {
      await handleStopMirror()
    }
    setDevices((prev) => {
      const next = new Map(prev)
      next.delete(serial)
      return next
    })
  }

  async function handleStartMirror(serial: string) {
    const entry = devices.get(serial)
    if (!entry) return
    const adb = entry.connection.getAdb?.() as Adb | undefined
    if (!adb) {
      setMirrorError('无法获取 ADB 实例（连接不支持 getAdb）')
      setMirrorSerial(serial)
      setScrcpyState('error')
      return
    }

    setMirrorSerial(serial)
    setScrcpyState('idle')
    setMirrorError(null)

    const session = new ScrcpySession(adb)
    session.onStateChange(setScrcpyState)
    sessionRef.current = session

    // 等 canvas ref 挂载后再 start
    requestAnimationFrame(() => {
      if (!canvasRef.current) {
        setMirrorError('Canvas 未挂载')
        setScrcpyState('error')
        return
      }
      session.start(canvasRef.current).catch((error) => {
        console.error('[投屏失败]', error)
        setMirrorError(formatError(error))
        setScrcpyState('error')
      })
    })
  }

  async function handleStopMirror() {
    if (sessionRef.current) {
      await sessionRef.current.stop()
      sessionRef.current = null
    }
    setMirrorSerial(null)
    setScrcpyState('idle')
    setMirrorError(null)
  }

  if (mirrorSerial) {
    return (
      <main className="app-shell">
        <MirrorView scrcpyState={scrcpyState} error={mirrorError} onStop={handleStopMirror} canvasRef={canvasRef} />
      </main>
    )
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero-title">
          <MonitorSmartphone aria-hidden="true" size={32} />
          <h1>WebScrcpy</h1>
        </div>
        <p>当前处于工程骨架阶段，正在建设前端应用壳和 Companion Service 基线。</p>
      </section>

      <section className="status-grid" aria-label="项目状态">
        <article>
          <Activity aria-hidden="true" />
          <h2>前端</h2>
          <p>Vite + React 应用已作为浏览器控制台入口。</p>
        </article>
        <article>
          <Server aria-hidden="true" />
          <h2>Companion</h2>
          <p>{healthMessage(health)}</p>
          <button type="button" onClick={handleCheckCompanion} disabled={checking}>
            {checking ? '检查中' : '检查 Companion'}
          </button>
        </article>
      </section>

      <section className="device-section" aria-label="设备连接">
        <h2>设备</h2>
        <DevicePicker onConnect={handleConnect} connecting={connecting} error={deviceError} />
        <div className="device-list">
          {[...devices.entries()].map(([serial, entry]) => (
            <DeviceCard
              key={serial}
              info={entry.info}
              state={entry.state}
              onDisconnect={() => handleDisconnect(serial)}
              onStartMirror={() => handleStartMirror(serial)}
            />
          ))}
        </div>
      </section>
    </main>
  )
}

function healthMessage(health: CompanionHealthStatus | null) {
  if (!health) {
    return '尚未检查 Companion Service。'
  }
  if (health.status === 'online') {
    return 'Companion Service 在线'
  }
  return health.message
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
