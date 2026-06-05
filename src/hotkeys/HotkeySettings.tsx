import { Camera, Mic, RotateCw, Video } from 'lucide-react'
import { useState } from 'react'
import type { HotkeyConfig } from './types'

const ROWS: { key: keyof HotkeyConfig; label: string; Icon: typeof Camera }[] = [
  { key: 'screenshot',   label: '截图',   Icon: Camera },
  { key: 'toggleRecord', label: '录屏开关', Icon: Video },
  { key: 'rotate',       label: '旋转屏幕', Icon: RotateCw },
  { key: 'toggleMute',   label: '静音开关', Icon: Mic },
]

export function HotkeySettings({
  hotkeys, onChange, onRecordingChange,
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
      {ROWS.map(({ key, label, Icon }) => (
        <div key={key} className="hotkey-row">
          <Icon size={14} aria-hidden="true" className="hotkey-icon" />
          <span className="hotkey-label">{label}</span>
          <button
            type="button"
            className={`hotkey-btn${recording === key ? ' hotkey-btn--recording' : ''}`}
            onClick={() => setRec(key)}
          >
            {recording === key ? '按下…' : hotkeys[key]}
          </button>
        </div>
      ))}
    </div>
  )
}
