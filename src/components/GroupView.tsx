import type { RefObject } from 'react'

interface DeviceItem {
  serial: string
  label: string
  canvasRef: RefObject<HTMLCanvasElement | null>
}

interface GroupViewProps {
  devices: DeviceItem[]
  focused: string | null
  onFocus: (serial: string | null) => void
}

export function GroupView({ devices, focused, onFocus }: GroupViewProps) {
  if (devices.length === 0) return null

  if (focused) {
    const dev = devices.find((d) => d.serial === focused)
    if (!dev) return null
    return (
      <div className="group-focused">
        <button type="button" className="group-back" onClick={() => onFocus(null)}>← 返回网格</button>
        <canvas ref={dev.canvasRef} className="mirror-view-canvas group-focused-canvas" />
      </div>
    )
  }

  return (
    <div
      className="group-grid"
      style={{ gridTemplateColumns: `repeat(${Math.ceil(Math.sqrt(devices.length))}, 1fr)` }}
    >
      {devices.map((dev) => (
        <div key={dev.serial} className="group-cell" onClick={() => onFocus(dev.serial)}>
          <canvas ref={dev.canvasRef} className="mirror-view-canvas group-cell-canvas" />
          <span className="group-cell-label">{dev.label}</span>
        </div>
      ))}
    </div>
  )
}
