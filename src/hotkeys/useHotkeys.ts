import { useEffect } from 'react'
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
  useEffect(() => {
    if (!enabled) return
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      if (e.code === hotkeys.screenshot) { e.preventDefault(); handlers.onScreenshot() }
      else if (e.code === hotkeys.toggleRecord) { e.preventDefault(); handlers.onToggleRecord() }
      else if (e.code === hotkeys.rotate) { e.preventDefault(); handlers.onRotate() }
      else if (e.code === hotkeys.toggleMute) { e.preventDefault(); handlers.onToggleMute() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hotkeys, handlers, enabled])
}
