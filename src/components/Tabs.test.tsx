import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Tabs } from './Tabs'

const tabs = [
  { key: 'files', label: '文件', content: <div>文件内容</div> },
  { key: 'ai', label: 'AI 对话', content: <div>AI 内容</div> },
]

describe('Tabs', () => {
  it('渲染所有标签按钮', () => {
    render(<Tabs tabs={tabs} active="files" onChange={vi.fn()} />)
    expect(screen.getByRole('tab', { name: '文件' })).toBeDefined()
    expect(screen.getByRole('tab', { name: 'AI 对话' })).toBeDefined()
  })

  it('显示当前 active 标签的内容', () => {
    render(<Tabs tabs={tabs} active="files" onChange={vi.fn()} />)
    expect(screen.getByText('文件内容')).toBeDefined()
    expect(screen.queryByText('AI 内容')).toBeNull()
  })

  it('切换 active 显示对应内容', () => {
    render(<Tabs tabs={tabs} active="ai" onChange={vi.fn()} />)
    expect(screen.getByText('AI 内容')).toBeDefined()
    expect(screen.queryByText('文件内容')).toBeNull()
  })

  it('点击标签触发 onChange', () => {
    const onChange = vi.fn()
    render(<Tabs tabs={tabs} active="files" onChange={onChange} />)
    fireEvent.click(screen.getByRole('tab', { name: 'AI 对话' }))
    expect(onChange).toHaveBeenCalledWith('ai')
  })

  it('active 标签有 aria-selected', () => {
    render(<Tabs tabs={tabs} active="files" onChange={vi.fn()} />)
    expect(screen.getByRole('tab', { name: '文件' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('tab', { name: 'AI 对话' }).getAttribute('aria-selected')).toBe('false')
  })
})
