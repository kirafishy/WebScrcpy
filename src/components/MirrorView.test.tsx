import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MirrorView } from './MirrorView'
import { createRef } from 'react'

describe('MirrorView', () => {
  it('渲染 canvas 元素', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" canvasRef={canvasRef} />)
    expect(canvasRef.current).toBeInstanceOf(HTMLCanvasElement)
  })

  it('idle 状态显示"等待启动"', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="idle" canvasRef={canvasRef} />)
    expect(screen.getByText('等待启动')).toBeDefined()
  })

  it('pushing 状态显示 loading spinner', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    const { container } = render(<MirrorView scrcpyState="pushing" canvasRef={canvasRef} />)
    expect(container.querySelector('.mirror-view-spinner')).not.toBeNull()
  })

  it('starting 状态显示 loading spinner', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    const { container } = render(<MirrorView scrcpyState="starting" canvasRef={canvasRef} />)
    expect(container.querySelector('.mirror-view-spinner')).not.toBeNull()
  })

  it('streaming 状态不显示状态文本', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" canvasRef={canvasRef} />)
    expect(screen.queryByText('推送中...')).toBeNull()
    expect(screen.queryByText('启动中...')).toBeNull()
  })

  it('error 状态显示错误详情', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="error" error="boom" canvasRef={canvasRef} />)
    expect(screen.getByText('boom')).toBeDefined()
  })

  it('error 状态显示重试按钮并触发 onRetry', () => {
    const onRetry = vi.fn()
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="error" error="boom" onRetry={onRetry} canvasRef={canvasRef} />)
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('canvas 有 tabindex 属性以接收键盘事件', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" canvasRef={canvasRef} />)
    expect(canvasRef.current?.getAttribute('tabindex')).toBe('0')
  })

  it('streaming 态渲染工具栏', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(
      <MirrorView scrcpyState="streaming" toolbar={<div>工具栏</div>} canvasRef={canvasRef} />,
    )
    expect(screen.getByText('工具栏')).toBeDefined()
  })

  it('drop 文件触发 onDropFiles', () => {
    const onDropFiles = vi.fn()
    const canvasRef = createRef<HTMLCanvasElement>()
    const { container } = render(
      <MirrorView scrcpyState="streaming" onDropFiles={onDropFiles} canvasRef={canvasRef} />,
    )
    const stage = container.querySelector('.mirror-view-stage')!
    const file = new File(['x'], 'a.apk')
    fireEvent.drop(stage, { dataTransfer: { files: [file] } })
    expect(onDropFiles).toHaveBeenCalledWith([file])
  })
})
