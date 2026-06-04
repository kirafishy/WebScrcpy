import { Smartphone } from 'lucide-react'
import type { ConnectionState, DeviceInfo } from '../adb/types'

interface DeviceCardProps {
  info: DeviceInfo
  state: ConnectionState
  onDisconnect: () => void
}

const stateLabels: Record<ConnectionState, string> = {
  disconnected: '已断开',
  connecting: '连接中',
  authenticating: '认证中',
  connected: '已连接',
}

export function DeviceCard({ info, state, onDisconnect }: DeviceCardProps) {
  return (
    <article className="device-card">
      <div className="device-card-header">
        <Smartphone aria-hidden="true" size={20} />
        <h3>{info.model}</h3>
        <span className={`device-state device-state--${state}`}>{stateLabels[state]}</span>
      </div>
      <p>
        <span>{info.serial}</span> · <span>Android {info.androidVersion}</span>
      </p>
      <button type="button" onClick={onDisconnect} className="btn-disconnect">
        断开
      </button>
    </article>
  )
}
