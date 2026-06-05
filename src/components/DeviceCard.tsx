import { Wifi } from 'lucide-react'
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
        <span className="device-card-model">{info.model}</span>
        {badge && <span className={`device-badge ${badge.cls}`}>{badge.label}</span>}
      </div>
      <div className="device-card-meta">
        <span>{info.serial}</span>
        <span className="device-card-sep">·</span>
        <span>Android {info.androidVersion}</span>
        {wifi && (
          <>
            <span className="device-card-sep">·</span>
            <Wifi size={12} aria-hidden="true" />
            <span>WiFi</span>
          </>
        )}
      </div>
      <div className="device-card-actions">
        {state === 'connected' && onStartMirror && (
          <button type="button" onClick={onStartMirror} className="btn-mirror">开始投屏</button>
        )}
        <button type="button" onClick={onDisconnect} className="btn-disconnect">断开</button>
      </div>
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
