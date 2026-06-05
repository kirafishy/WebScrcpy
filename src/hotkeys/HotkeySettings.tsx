import { useState } from 'react'
import type { HotkeyConfig } from './types'

const LABELS: Record<keyof HotkeyConfig, string> = {
  screenshot: '截图',
  toggleRecord: '录屏开关',
  rotate: '旋转屏幕',
  toggleMute: '静音开关',
}

export function HotkeySettings({
  hotkeys,
  onChange,
  onRecordingChange,
}: {
  hotkeys: HotkeyConfig
  onChange: (h: HotkeyConfig) => void
  onRecordingChange?: (recording: boolean) => void
}) {
  const [recording, setRecording] = useState<keyof HotkeyConfig | null>(null)

  function setRec(key: keyof HotkeyConfig | null) {
    setRecording(key)
    onRecordingChange?.(key !== null)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!recording) return
    e.preventDefault()
    if (e.code === 'Escape') { setRec(null); return }
    onChange({ ...hotkeys, [recording]: e.code })
    setRec(null)
  }

  return (
    <div className="hotkey-settings" onKeyDown={handleKeyDown} tabIndex={-1}>
      {(Object.keys(LABELS) as Array<keyof HotkeyConfig>).map((key) => (
        <div key={key} className="hotkey-row">
          <span>{LABELS[key]}</span>
          <button
            type="button"
            className={`hotkey-btn${recording === key ? ' hotkey-btn--recording' : ''}`}
            onClick={() => setRec(key)}
          >
            {recording === key ? '按下新按键…' : hotkeys[key]}
          </button>
        </div>
      ))}
    </div>
  )
}
