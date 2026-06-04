import type { ScrcpyStartOptions } from '../scrcpy/types'

interface MirrorOptionsProps {
  options: Required<ScrcpyStartOptions>
  onChange: (options: Required<ScrcpyStartOptions>) => void
  onStart?: () => void
}

const SIZE_CHOICES = [1280, 1920, 2560]
const FPS_CHOICES = [30, 60]
const BITRATE_CHOICES = [
  { label: '4 Mbps', value: 4_000_000 },
  { label: '8 Mbps', value: 8_000_000 },
  { label: '16 Mbps', value: 16_000_000 },
]

export function MirrorOptions({ options, onChange, onStart }: MirrorOptionsProps) {
  return (
    <div className="mirror-options">
      <label>
        分辨率
        <select
          aria-label="分辨率"
          value={options.maxSize}
          onChange={(e) => onChange({ ...options, maxSize: Number(e.target.value) })}
        >
          {SIZE_CHOICES.map((size) => (
            <option key={size} value={size}>
              {size}p
            </option>
          ))}
        </select>
      </label>

      <label>
        帧率
        <select
          aria-label="帧率"
          value={options.maxFps}
          onChange={(e) => onChange({ ...options, maxFps: Number(e.target.value) })}
        >
          {FPS_CHOICES.map((fps) => (
            <option key={fps} value={fps}>
              {fps} FPS
            </option>
          ))}
        </select>
      </label>

      <label>
        码率
        <select
          aria-label="码率"
          value={options.bitRate}
          onChange={(e) => onChange({ ...options, bitRate: Number(e.target.value) })}
        >
          {BITRATE_CHOICES.map((br) => (
            <option key={br.value} value={br.value}>
              {br.label}
            </option>
          ))}
        </select>
      </label>

      {onStart && (
        <button type="button" onClick={onStart} className="btn-mirror">
          重新投屏
        </button>
      )}
    </div>
  )
}
