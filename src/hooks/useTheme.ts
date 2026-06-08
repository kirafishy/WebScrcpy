import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark' | 'follow' | 'unity'
export type ResolvedTheme = 'light' | 'dark' | 'unity'

const STORAGE_KEY = 'themeMode'
const DEFAULT_THEME_MODE: ThemeMode = 'unity'
const THEME_MODES: ThemeMode[] = ['unity', 'light', 'dark', 'follow']

function isThemeMode(value: string | null): value is ThemeMode {
  return THEME_MODES.includes(value as ThemeMode)
}

function getStoredThemeMode(): ThemeMode {
  const stored = localStorage.getItem(STORAGE_KEY)
  return isThemeMode(stored) ? stored : DEFAULT_THEME_MODE
}

function getResolvedTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'unity') return 'unity'
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  return mode === 'dark' || (mode === 'follow' && prefersDark) ? 'dark' : 'light'
}

function applyTheme(mode: ThemeMode): ResolvedTheme {
  const resolvedTheme = getResolvedTheme(mode)
  document.documentElement.dataset.theme = resolvedTheme
  document.documentElement.dataset.themeMode = mode
  return resolvedTheme
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => getStoredThemeMode())
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => getResolvedTheme(mode))

  useEffect(() => {
    setResolvedTheme(applyTheme(mode))
  }, [mode])

  // 跟随系统模式时监听系统偏好变化
  useEffect(() => {
    if (mode !== 'follow') return
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return
    const handler = () => setResolvedTheme(applyTheme('follow'))
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [mode])

  const setMode = useCallback((next: ThemeMode) => {
    localStorage.setItem(STORAGE_KEY, next)
    setModeState(next)
  }, [])

  const cycleTheme = useCallback(() => {
    const next: ThemeMode = mode === 'follow' ? 'light' : mode === 'light' ? 'dark' : mode === 'dark' ? 'unity' : 'follow'
    setMode(next)
  }, [mode, setMode])

  return { mode, resolvedTheme, cycleTheme, setMode }
}
