import { useState, useEffect, useCallback } from 'react'
import { WifiAdbTransport } from '../adb/wifi-transport'
import type { AdbConnection } from '../adb/transport'

interface WifiConnectProps {
  companionOnline: boolean
  onConnected: (connection: AdbConnection) => void
}

export function WifiConnect({ companionOnline, onConnected }: WifiConnectProps) {
  const [devices, setDevices] = useState<string[]>([])
  const [selected, setSelected] = useState('')
  const [host, setHost] = useState('')
  const [port, setPort] = useState('5555')
  const [connecting, setConnecting] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const scan = useCallback(() => {
    if (!companionOnline) return
    setScanning(true)
    fetch('http://localhost:8081/devices')
      .then(r => r.json())
      .then((data: { devices: string[] }) => setDevices(data.devices))
      .catch(() => setDevices([]))
      .finally(() => setScanning(false))
  }, [companionOnline])

  useEffect(() => { scan() }, [scan])

  async function handleConnect() {
    const target = selected || host.trim()
    if (!target) return
    const [h, p] = target.includes(':') ? target.split(':') : [target, port]
    setConnecting(true)
    setError(null)
    try {
      const conn = await new WifiAdbTransport().connect(h, parseInt(p) || 5555)
      onConnected(conn)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setConnecting(false)
    }
  }

  if (!companionOnline) {
    return <p className="wifi-hint">启动 <code>npm run companion:dev</code> 以启用 WiFi 连接</p>
  }

  return (
    <div className="wifi-connect">
      <div className="wifi-scan-row">
        <button type="button" onClick={scan} disabled={scanning} className="wifi-scan-btn">
          {scanning ? '扫描中…' : '扫描设备'}
        </button>
        {devices.length === 0 && !scanning && <span className="wifi-hint">未发现设备</span>}
      </div>
      {devices.length > 0 && (
        <ul className="wifi-device-list" role="listbox">
          {devices.map(d => (
            <li key={d} role="option" aria-selected={selected === d}
              className={`wifi-device-item${selected === d ? ' selected' : ''}`}
              onClick={() => { setSelected(d); setHost('') }}
            >{d}</li>
          ))}
        </ul>
      )}
      <div className="wifi-connect-row">
        <input type="text" placeholder="手动输入 IP" value={host}
          onChange={(e) => { setHost(e.target.value); setSelected('') }}
          onKeyDown={(e) => e.key === 'Enter' && void handleConnect()}
          className="wifi-input" aria-label="设备 IP 地址"
        />
        <input type="number" value={port} onChange={(e) => setPort(e.target.value)}
          className="wifi-port" aria-label="端口" disabled={!!selected}
        />
        <button type="button" onClick={() => void handleConnect()}
          disabled={connecting || (!selected && !host.trim())}>
          {connecting ? '连接中…' : 'WiFi 连接'}
        </button>
      </div>
      {error && <p className="wifi-error" role="alert">{error}</p>}
    </div>
  )
}
