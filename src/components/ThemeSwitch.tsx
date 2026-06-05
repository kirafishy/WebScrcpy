import { Moon, Sun, SunMoon } from 'lucide-react'
import type { ThemeMode } from '../hooks/useTheme'

const LABELS: Record<ThemeMode, string> = { light: '白天', dark: '黑夜', follow: '跟随' }
const SEGMENT_LABELS: Record<ThemeMode, string> = { light: '白天', dark: '黑夜', follow: '跟随设备' }
const ICONS: Record<ThemeMode, typeof Sun> = { light: Sun, dark: Moon, follow: SunMoon }
const SEGMENTS: ThemeMode[] = ['follow', 'light', 'dark']

interface ThemeSwitchProps {
  mode: ThemeMode
  onCycle: () => void
}

/** 循环切换主题：跟随 → 白天 → 黑夜 → 跟随 */
export function ThemeSwitch({ mode, onCycle }: ThemeSwitchProps) {
  return (
    <button type="button" className="theme-switch" onClick={onCycle} aria-label={`主题模式：${LABELS[mode]}`}>
      <span className="sr-only">{LABELS[mode]}</span>
      {SEGMENTS.map((segment) => {
        const Icon = ICONS[segment]
        return (
          <span
            key={segment}
            className="theme-switch-segment"
            data-active={segment === mode}
            aria-label={SEGMENT_LABELS[segment]}
          >
            <Icon size={14} aria-hidden="true" />
          </span>
        )
      })}
    </button>
  )
}
