import { useState, type DragEvent, type ReactNode, type RefObject } from 'react'
import type { ScrcpyState } from '../scrcpy/types'

interface MirrorViewProps {
  scrcpyState: ScrcpyState
  error?: string | null
  onRetry?: () => void
  onDropFiles?: (files: File[]) => void
  toolbar?: ReactNode
  overlay?: ReactNode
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
  onRetry,
  onDropFiles,
  toolbar,
  overlay,
  canvasRef,
}: MirrorViewProps) {
  const label = stateLabels[scrcpyState]
  const isLoading = LOADING_STATES.includes(scrcpyState)
  const [dragActive, setDragActive] = useState(false)

  function handleDragOver(e: DragEvent) {
    // 始终阻止默认，避免浏览器把拖入的文件当作导航直接打开
    e.preventDefault()
    if (!onDropFiles) return
    e.dataTransfer.dropEffect = 'copy'
    setDragActive(true)
  }

  function handleDragLeave() {
    setDragActive(false)
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    setDragActive(false)
    if (!onDropFiles) return
    const files = Array.from(e.dataTransfer.files)
    if (files.length) onDropFiles(files)
  }

  return (
    <section
      className="mirror-view"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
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
      <div className={`mirror-view-stage${dragActive ? ' mirror-view-stage--drag' : ''}`}>
        <div className="mirror-view-canvas-wrap">
          <canvas ref={canvasRef} tabIndex={0} className="mirror-view-canvas" />
          {scrcpyState === 'streaming' && overlay}
        </div>
        {scrcpyState === 'streaming' && toolbar}
        {dragActive && <div className="mirror-view-drop-hint">松开上传到设备（APK 自动安装）</div>}
      </div>
    </section>
  )
}
