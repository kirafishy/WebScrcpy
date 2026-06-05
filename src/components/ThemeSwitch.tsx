import { Moon, Sun, SunMoon } from 'lucide-react'
import type { ThemeMode } from '../hooks/useTheme'

const LABELS: Record<ThemeMode, string> = { light: '白天', dark: '黑夜', follow: '跟随系统' }
const ICONS: Record<ThemeMode, typeof Sun> = { light: Sun, dark: Moon, follow: SunMoon }

interface ThemeSwitchProps {
  mode: ThemeMode
  onCycle: () => void
}

/** 循环切换主题：跟随 → 白天 → 黑夜 → 跟随 */
export function ThemeSwitch({ mode, onCycle }: ThemeSwitchProps) {
  const Icon = ICONS[mode]
  return (
    <button
      type="button"
      className="theme-switch"
      onClick={onCycle}
      aria-label={`当前主题：${LABELS[mode]}。点击切换主题。`}
      title={`当前主题：${LABELS[mode]}。点击切换主题。`}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  )
}
