import { useEffect, useRef } from 'react'
import type { HotkeyConfig } from './types'

export function useHotkeys(
  hotkeys: HotkeyConfig,
  handlers: {
    onScreenshot: () => void
    onToggleRecord: () => void
    onRotate: () => void
    onToggleMute: () => void
  },
  enabled: boolean,
) {
  // 用 ref 持有最新 handlers/hotkeys，避免 effect 因对象引用变化频繁重建
  const ref = useRef({ hotkeys, handlers })
  ref.current = { hotkeys, handlers }

  useEffect(() => {
    if (!enabled) return
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      const { hotkeys: hk, handlers: hd } = ref.current
      if (e.code === hk.screenshot) { e.preventDefault(); hd.onScreenshot() }
      else if (e.code === hk.toggleRecord) { e.preventDefault(); hd.onToggleRecord() }
      else if (e.code === hk.rotate) { e.preventDefault(); hd.onRotate() }
      else if (e.code === hk.toggleMute) { e.preventDefault(); hd.onToggleMute() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
