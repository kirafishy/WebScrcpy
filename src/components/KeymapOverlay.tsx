import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { KeymapControl } from '../keymap/types'

interface KeymapOverlayProps {
  controls: KeymapControl[]
  editing: boolean
  selectedId?: string | null
  canvasRef: RefObject<HTMLCanvasElement | null>
  onSelect?: (id: string) => void
  onMove?: (id: string, x: number, y: number) => void
}

function controlLabel(c: KeymapControl): string {
  if (c.type === 'joystick') return '摇杆'
  if (c.type === 'fps') return 'FPS'
  return c.key.replace(/^Key/, '').replace(/^Digit/, '')
}

/**
 * 画面上的按键映射控件标记。
 * editing=true：可拖动调位置、点击选中（pointer-events 开启）。
 * editing=false：仅半透明提示，不拦截触控。
 */
export function KeymapOverlay({
  controls,
  editing,
  selectedId,
  canvasRef,
  onSelect,
  onMove,
}: KeymapOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null)

  // 同步 overlay 位置和尺寸到 canvas，解决侧边栏折叠后控件偏移
  useLayoutEffect(() => {
    if (!canvasRef.current || !overlayRef.current) return
    const canvas = canvasRef.current
    const overlay = overlayRef.current

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect()
      overlay.style.left = `${rect.left}px`
      overlay.style.top = `${rect.top}px`
      overlay.style.width = `${rect.width}px`
      overlay.style.height = `${rect.height}px`
    }

    syncSize()
    const observer = new ResizeObserver(syncSize)
    observer.observe(canvas)
    window.addEventListener('resize', syncSize)
    // 折叠侧边栏时 canvas 位移但尺寸不变，transitionend 后重新同步
    document.addEventListener('transitionend', syncSize)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', syncSize)
      document.removeEventListener('transitionend', syncSize)
    }
  }, [canvasRef])
  function handlePointerDown(e: React.PointerEvent, id: string) {
    if (!editing) return
    e.preventDefault()
    onSelect?.(id)
    if (!onMove) return
    // 用 canvas 实际渲染区域（非 canvas-wrap）做坐标基准，避免折叠侧边栏后偏移
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    // 记录按下时鼠标相对控件锚点的偏移，避免拖动瞬移
    const control = controls.find((c) => c.id === id)
    if (!control) return
    const offsetX = e.clientX - (rect.left + control.x * rect.width)
    const offsetY = e.clientY - (rect.top + control.y * rect.height)

    const move = (ev: PointerEvent) => {
      const x = Math.max(0, Math.min(1, (ev.clientX - offsetX - rect.left) / rect.width))
      const y = Math.max(0, Math.min(1, (ev.clientY - offsetY - rect.top) / rect.height))
      onMove(id, x, y)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <div ref={overlayRef} className={`keymap-overlay${editing ? ' keymap-overlay--editing' : ''}`}>
      {controls.map((c) => (
        <button
          key={c.id}
          type="button"
          className={`keymap-marker keymap-marker--${c.type}${
            selectedId === c.id ? ' keymap-marker--selected' : ''
          }`}
          style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
          onPointerDown={(e) => handlePointerDown(e, c.id)}
          aria-label={`映射控件 ${controlLabel(c)}`}
          tabIndex={editing ? 0 : -1}
        >
          {controlLabel(c)}
        </button>
      ))}
    </div>
  )
}
