import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MirrorOptions } from './MirrorOptions'
import { SCRCPY_DEFAULT_OPTIONS } from '../scrcpy/types'

describe('MirrorOptions', () => {
  it('渲染分辨率/FPS/码率选择', () => {
    render(<MirrorOptions options={SCRCPY_DEFAULT_OPTIONS} onChange={vi.fn()} onStart={vi.fn()} />)
    expect(screen.getByLabelText('分辨率')).toBeDefined()
    expect(screen.getByLabelText('帧率')).toBeDefined()
    expect(screen.getByLabelText('码率')).toBeDefined()
  })

  it('默认值反映当前 options', () => {
    render(<MirrorOptions options={SCRCPY_DEFAULT_OPTIONS} onChange={vi.fn()} onStart={vi.fn()} />)
    const maxSize = screen.getByLabelText('分辨率') as HTMLSelectElement
    expect(maxSize.value).toBe(String(SCRCPY_DEFAULT_OPTIONS.maxSize))
  })

  it('修改分辨率触发 onChange', () => {
    const onChange = vi.fn()
    render(<MirrorOptions options={SCRCPY_DEFAULT_OPTIONS} onChange={onChange} onStart={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('分辨率'), { target: { value: '1280' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ maxSize: 1280 }))
  })

  it('修改帧率触发 onChange', () => {
    const onChange = vi.fn()
    render(<MirrorOptions options={SCRCPY_DEFAULT_OPTIONS} onChange={onChange} onStart={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('帧率'), { target: { value: '30' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ maxFps: 30 }))
  })

  it('修改码率触发 onChange', () => {
    const onChange = vi.fn()
    render(<MirrorOptions options={SCRCPY_DEFAULT_OPTIONS} onChange={onChange} onStart={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('码率'), { target: { value: '4000000' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ bitRate: 4000000 }))
  })

  it('传 onStart 时显示重新投屏按钮并触发', () => {
    const onStart = vi.fn()
    render(<MirrorOptions options={SCRCPY_DEFAULT_OPTIONS} onChange={vi.fn()} onStart={onStart} />)
    fireEvent.click(screen.getByRole('button', { name: '重新投屏' }))
    expect(onStart).toHaveBeenCalledOnce()
  })

  it('不传 onStart 时不渲染按钮', () => {
    render(<MirrorOptions options={SCRCPY_DEFAULT_OPTIONS} onChange={vi.fn()} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
