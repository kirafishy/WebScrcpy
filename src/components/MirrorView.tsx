import type { RefObject } from 'react'
import type { ScrcpyState } from '../scrcpy/types'

interface MirrorViewProps {
  scrcpyState: ScrcpyState
  error?: string | null
  onStop: () => void
  canvasRef: RefObject<HTMLCanvasElement | null>
}

const stateLabels: Partial<Record<ScrcpyState, string>> = {
  idle: '等待启动',
  pushing: '推送中...',
  starting: '启动中...',
  error: '投屏失败',
  stopped: '已停止',
}

export function MirrorView({ scrcpyState, error, onStop, canvasRef }: MirrorViewProps) {
  const label = stateLabels[scrcpyState]

  return (
    <section className="mirror-view">
      {label && <div className="mirror-view-status">{label}</div>}
      {scrcpyState === 'error' && error && (
        <pre className="mirror-view-error" role="alert">
          {error}
        </pre>
      )}
      <canvas ref={canvasRef} tabIndex={0} className="mirror-view-canvas" />
      <button type="button" onClick={onStop} className="btn-stop" aria-label="停止投屏">
        {scrcpyState === 'error' ? '返回' : '停止投屏'}
      </button>
    </section>
  )
}
