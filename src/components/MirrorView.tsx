import type { ReactNode, RefObject } from 'react'
import type { ScrcpyState } from '../scrcpy/types'

interface MirrorViewProps {
  scrcpyState: ScrcpyState
  error?: string | null
  onRetry?: () => void
  toolbar?: ReactNode
  canvasRef: RefObject<HTMLCanvasElement | null>
}

const stateLabels: Partial<Record<ScrcpyState, string>> = {
  idle: '等待启动',
  pushing: '推送中...',
  starting: '启动中...',
  error: '投屏失败',
  stopped: '已停止',
}

const LOADING_STATES: ScrcpyState[] = ['pushing', 'starting']

export function MirrorView({ scrcpyState, error, onRetry, toolbar, canvasRef }: MirrorViewProps) {
  const label = stateLabels[scrcpyState]
  const isLoading = LOADING_STATES.includes(scrcpyState)

  return (
    <section className="mirror-view">
      {label && scrcpyState !== 'streaming' && (
        <div className="mirror-view-status">
          {isLoading && <span className="mirror-view-spinner" aria-hidden="true" />}
          {label}
        </div>
      )}
      {scrcpyState === 'error' && error && (
        <pre className="mirror-view-error" role="alert">
          {error}
        </pre>
      )}
      {scrcpyState === 'error' && onRetry && (
        <button type="button" onClick={onRetry} className="btn-retry" aria-label="重试">
          重试
        </button>
      )}
      <div className="mirror-view-stage">
        <canvas ref={canvasRef} tabIndex={0} className="mirror-view-canvas" />
        {scrcpyState === 'streaming' && toolbar}
      </div>
    </section>
  )
}
