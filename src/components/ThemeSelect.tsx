import type { ThemeMode } from '../hooks/useTheme'

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'unity', label: 'Unity' },
  { value: 'light', label: '白天' },
  { value: 'dark', label: '黑夜' },
  { value: 'follow', label: '跟随系统' },
]

interface ThemeSelectProps {
  mode: ThemeMode
  onChange: (mode: ThemeMode) => void
}

/** 在设置区块中显式选择主题。 */
export function ThemeSelect({ mode, onChange }: ThemeSelectProps) {
  return (
    <label className="setting-select">
      <span>主题</span>
      <select
        aria-label="主题"
        value={mode}
        onChange={(event) => onChange(event.target.value as ThemeMode)}
      >
        {THEME_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
