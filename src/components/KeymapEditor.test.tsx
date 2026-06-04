import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { KeymapEditor } from './KeymapEditor'
import type { KeymapScheme } from '../keymap/types'

const scheme: KeymapScheme = {
  id: 's1',
  name: '方案1',
  controls: [{ id: 'c1', type: 'tap', key: 'KeyE', x: 0.5, y: 0.5 }],
}

describe('KeymapEditor', () => {
  it('渲染现有控件列表', () => {
    render(<KeymapEditor scheme={scheme} onChange={vi.fn()} />)
    expect(screen.getByText(/KeyE/)).toBeDefined()
  })

  it('添加 tap 控件触发 onChange', () => {
    const onChange = vi.fn()
    render(<KeymapEditor scheme={scheme} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: '添加点击' }))
    expect(onChange).toHaveBeenCalled()
    const updated = onChange.mock.calls[0][0] as KeymapScheme
    expect(updated.controls.length).toBe(2)
  })

  it('添加摇杆控件', () => {
    const onChange = vi.fn()
    render(<KeymapEditor scheme={scheme} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: '添加摇杆' }))
    const updated = onChange.mock.calls[0][0] as KeymapScheme
    expect(updated.controls.some((c) => c.type === 'joystick')).toBe(true)
  })

  it('删除控件', () => {
    const onChange = vi.fn()
    render(<KeymapEditor scheme={scheme} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: '删除 c1' }))
    const updated = onChange.mock.calls[0][0] as KeymapScheme
    expect(updated.controls.length).toBe(0)
  })

  it('导出 JSON 显示在文本域', () => {
    render(<KeymapEditor scheme={scheme} onChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: '导出 JSON' }))
    const textarea = screen.getByLabelText('JSON') as HTMLTextAreaElement
    expect(textarea.value).toContain('KeyE')
  })

  it('导入 JSON 触发 onChange', () => {
    const onChange = vi.fn()
    render(<KeymapEditor scheme={scheme} onChange={onChange} />)
    const textarea = screen.getByLabelText('JSON') as HTMLTextAreaElement
    const newScheme: KeymapScheme = {
      id: 's2',
      name: '导入',
      controls: [{ id: 'x', type: 'tap', key: 'KeyQ', x: 0.1, y: 0.1 }],
    }
    fireEvent.change(textarea, { target: { value: JSON.stringify(newScheme) } })
    fireEvent.click(screen.getByRole('button', { name: '导入 JSON' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ name: '导入' }))
  })
})
