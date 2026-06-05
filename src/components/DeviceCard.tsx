import { Wifi, Unlink } from 'lucide-react'
import type { ConnectionState, DeviceInfo } from '../adb/types'
import type { ScrcpyStartOptions } from '../scrcpy/types'
// 注意：ScrcpyStartOptions.bitRate 单位为 bps

interface DeviceCardProps {
  info: DeviceInfo
  state: ConnectionState
  onDisconnect: () => void
  onStartMirror?: () => void
  /** 当前设备的投屏参数（streaming 状态下显示底部三栏） */
  options?: Required<ScrcpyStartOptions>
  /** 是否为当前正在投屏的设备（选中态） */
  active?: boolean
  /** 是否为 WiFi 设备 */
  wifi?: boolean
}

const STATE_BADGE: Partial<Record<ConnectionState, { label: string; cls: string }>> = {
  connected: { label: '已连接', cls: 'device-badge--connected' },
  connecting: { label: '连接中', cls: 'device-badge--connecting' },
  authenticating: { label: '认证中', cls: 'device-badge--connecting' },
}

export function DeviceCard({ info, state, onDisconnect, onStartMirror, options, active, wifi }: DeviceCardProps) {
  const badge = STATE_BADGE[state]
  return (
    <article className={`device-card${active ? ' device-card--active' : ''}`}>
      <div className="device-card-header">
        <span className="device-card-online-dot" aria-hidden="true" />
        <span className="device-card-model" title={info.model}>{info.model}</span>
        {wifi && <Wifi size={12} className="device-card-wifi-icon" aria-hidden="true" />}
        {badge && <span className={`device-badge ${badge.cls}`}>{badge.label}</span>}
        <button
          type="button"
          className="device-card-disconnect-btn"
          onClick={onDisconnect}
          title="断开连接"
          aria-label="断开连接"
        >
          <Unlink size={13} aria-hidden="true" />
          <span className="device-card-disconnect-text">断开</span>
        </button>
      </div>
      {state === 'connected' && onStartMirror && (
        <div className="device-card-actions">
          <button type="button" onClick={onStartMirror} className="btn-mirror">开始投屏</button>
        </div>
      )}
      {active && options && (
        <div className="device-card-params">
          <div className="device-card-param">
            <span className="device-card-param-label">分辨率</span>
            <span className="device-card-param-value">{options.maxSize}p</span>
          </div>
          <div className="device-card-param">
            <span className="device-card-param-label">帧率</span>
            <span className="device-card-param-value">{options.maxFps} FPS</span>
          </div>
          <div className="device-card-param">
            <span className="device-card-param-label">码率</span>
            <span className="device-card-param-value">{(options.bitRate / 1_000_000)} Mbps</span>
          </div>
        </div>
      )}
    </article>
  )
}
