import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MirrorView } from './MirrorView'
import { createRef } from 'react'

describe('MirrorView', () => {
  it('渲染 canvas 元素', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(canvasRef.current).toBeInstanceOf(HTMLCanvasElement)
  })

  it('idle 状态显示"等待启动"', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="idle" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.getByText('等待启动')).toBeDefined()
  })

  it('pushing 状态显示"推送中"', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="pushing" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.getByText('推送中...')).toBeDefined()
  })

  it('starting 状态显示"启动中"', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="starting" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.getByText('启动中...')).toBeDefined()
  })

  it('streaming 状态不显示状态文本', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.queryByText('推送中...')).toBeNull()
    expect(screen.queryByText('启动中...')).toBeNull()
  })

  it('error 状态显示"投屏失败"', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="error" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.getByText('投屏失败')).toBeDefined()
  })

  it('停止按钮触发 onStop', () => {
    const onStop = vi.fn()
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" onStop={onStop} canvasRef={canvasRef} />)
    fireEvent.click(screen.getByRole('button', { name: '停止投屏' }))
    expect(onStop).toHaveBeenCalledOnce()
  })

  it('canvas 有 tabindex 属性以接收键盘事件', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(canvasRef.current?.getAttribute('tabindex')).toBe('0')
  })

  it('pushing 状态显示 loading spinner', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    const { container } = render(
      <MirrorView scrcpyState="pushing" onStop={vi.fn()} canvasRef={canvasRef} />,
    )
    expect(container.querySelector('.mirror-view-spinner')).not.toBeNull()
  })

  it('starting 状态显示 loading spinner', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    const { container } = render(
      <MirrorView scrcpyState="starting" onStop={vi.fn()} canvasRef={canvasRef} />,
    )
    expect(container.querySelector('.mirror-view-spinner')).not.toBeNull()
  })

  it('streaming 状态不显示 spinner', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    const { container } = render(
      <MirrorView scrcpyState="streaming" onStop={vi.fn()} canvasRef={canvasRef} />,
    )
    expect(container.querySelector('.mirror-view-spinner')).toBeNull()
  })

  it('error 状态显示重试按钮并触发 onRetry', () => {
    const onRetry = vi.fn()
    const canvasRef = createRef<HTMLCanvasElement>()
    render(
      <MirrorView scrcpyState="error" error="boom" onStop={vi.fn()} onRetry={onRetry} canvasRef={canvasRef} />,
    )
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('未传 onRetry 时 error 态不渲染重试按钮', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="error" error="boom" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.queryByRole('button', { name: '重试' })).toBeNull()
  })

  it('streaming 状态显示全屏按钮', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.getByRole('button', { name: '全屏' })).toBeDefined()
  })

  it('点击全屏按钮不抛错（jsdom 无 requestFullscreen）', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(() => fireEvent.click(screen.getByRole('button', { name: '全屏' }))).not.toThrow()
  })

  it('streaming 态显示静音按钮并触发 onToggleMute', () => {
    const onToggleMute = vi.fn()
    const canvasRef = createRef<HTMLCanvasElement>()
    render(
      <MirrorView
        scrcpyState="streaming"
        muted={true}
        onToggleMute={onToggleMute}
        onStop={vi.fn()}
        canvasRef={canvasRef}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '取消静音' }))
    expect(onToggleMute).toHaveBeenCalledOnce()
  })

  it('未静音时按钮显示"静音"', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(
      <MirrorView
        scrcpyState="streaming"
        muted={false}
        onToggleMute={vi.fn()}
        onStop={vi.fn()}
        canvasRef={canvasRef}
      />,
    )
    expect(screen.getByRole('button', { name: '静音' })).toBeDefined()
  })

  it('未传 onToggleMute 时不渲染静音按钮', () => {
    const canvasRef = createRef<HTMLCanvasElement>()
    render(<MirrorView scrcpyState="streaming" onStop={vi.fn()} canvasRef={canvasRef} />)
    expect(screen.queryByRole('button', { name: '静音' })).toBeNull()
    expect(screen.queryByRole('button', { name: '取消静音' })).toBeNull()
  })
})
