import { Cable } from 'lucide-react'
import type { DeviceError } from '../adb/types'

interface DevicePickerProps {
  onConnect: () => void
  connecting: boolean
  error?: DeviceError | null
}

export function DevicePicker({ onConnect, connecting, error }: DevicePickerProps) {
  return (
    <div className="device-picker">
      <button type="button" className="btn-primary" onClick={onConnect} disabled={connecting}>
        <Cable aria-hidden="true" size={16} />
        {connecting ? '连接中…' : '连接设备'}
      </button>
      {error && <p className="error-message" role="alert">{error.message}</p>}
    </div>
  )
}
