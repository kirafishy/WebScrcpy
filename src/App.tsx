import { Activity, MonitorSmartphone, Server } from 'lucide-react'
import { useState } from 'react'
import type { AdbTransportService } from './adb/transport'
import type { ConnectionState, DeviceError, DeviceInfo } from './adb/types'
import { checkCompanionHealth, type CompanionHealthStatus } from './app/companionHealth'
import { DeviceCard } from './components/DeviceCard'
import { DevicePicker } from './components/DevicePicker'
import './styles.css'

type AppProps = {
  checkHealth?: typeof checkCompanionHealth
  deviceTransport?: AdbTransportService
}

interface DeviceEntry {
  info: DeviceInfo
  state: ConnectionState
}

export function App({ checkHealth = checkCompanionHealth, deviceTransport }: AppProps) {
  const [health, setHealth] = useState<CompanionHealthStatus | null>(null)
  const [checking, setChecking] = useState(false)
  const [devices, setDevices] = useState<Map<string, DeviceEntry>>(new Map())
  const [connecting, setConnecting] = useState(false)
  const [deviceError, setDeviceError] = useState<DeviceError | null>(null)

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
        next.set(info.serial, { info, state: 'connected' })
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
    setDevices((prev) => {
      const next = new Map(prev)
      next.delete(serial)
      return next
    })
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
