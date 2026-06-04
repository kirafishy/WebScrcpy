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
})
