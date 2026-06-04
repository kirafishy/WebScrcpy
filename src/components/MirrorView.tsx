import type { ReactNode, RefObject } from 'react'
import type { ScrcpyState } from '../scrcpy/types'

interface MirrorViewProps {
  scrcpyState: ScrcpyState
  error?: string | null
  muted?: boolean
  onStop: () => void
  onRetry?: () => void
  onToggleMute?: () => void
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

export function MirrorView({
  scrcpyState,
  error,
  muted,
  onStop,
  onRetry,
  onToggleMute,
  toolbar,
  canvasRef,
}: MirrorViewProps) {
  const label = stateLabels[scrcpyState]
  const isLoading = LOADING_STATES.includes(scrcpyState)

  function handleFullscreen() {
    canvasRef.current?.requestFullscreen?.().catch(() => {})
  }

  return (
    <section className="mirror-view">
      {label && (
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
      <div className="mirror-view-stage">
        <canvas ref={canvasRef} tabIndex={0} className="mirror-view-canvas" />
        {scrcpyState === 'streaming' && toolbar}
      </div>
      <div className="mirror-view-actions">
        {scrcpyState === 'streaming' && (
          <button type="button" onClick={handleFullscreen} className="btn-fullscreen" aria-label="全屏">
            全屏
          </button>
        )}
        {scrcpyState === 'streaming' && onToggleMute && (
          <button
            type="button"
            onClick={onToggleMute}
            className="btn-mute"
            aria-label={muted ? '取消静音' : '静音'}
          >
            {muted ? '取消静音' : '静音'}
          </button>
        )}
        {scrcpyState === 'error' && onRetry && (
          <button type="button" onClick={onRetry} className="btn-retry" aria-label="重试">
            重试
          </button>
        )}
        <button type="button" onClick={onStop} className="btn-stop" aria-label="停止投屏">
          {scrcpyState === 'error' ? '返回' : '停止投屏'}
        </button>
      </div>
    </section>
  )
}
