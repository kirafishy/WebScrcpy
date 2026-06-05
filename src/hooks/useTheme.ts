import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark' | 'follow'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'themeMode'

function getResolvedTheme(mode: ThemeMode): ResolvedTheme {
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
  const [mode, setModeState] = useState<ThemeMode>(
    () => (localStorage.getItem(STORAGE_KEY) as ThemeMode | null) ?? 'follow',
  )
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

  const cycleTheme = useCallback(() => {
    const next: ThemeMode = mode === 'follow' ? 'light' : mode === 'light' ? 'dark' : 'follow'
    localStorage.setItem(STORAGE_KEY, next)
    setModeState(next)
  }, [mode])

  return { mode, resolvedTheme, cycleTheme }
}
