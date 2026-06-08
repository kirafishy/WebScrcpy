import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AiChat } from './AiChat'

describe('AiChat', () => {
  beforeEach(() => {
    localStorage.clear()
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('使用 Claude 风格的空对话 surface 和 composer 结构', () => {
    localStorage.setItem('ai-api-key', 'test-key')

    const { container } = render(<AiChat />)

    expect(container.querySelector('.ai-empty-state')).toBeInTheDocument()
    expect(screen.getByText('开始一段 AI 对话')).toBeInTheDocument()
    expect(container.querySelector('.ai-composer')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('输入问题，按 Ctrl+Enter 发送')).toHaveClass('ai-input')
  })
})
