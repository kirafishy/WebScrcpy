import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { AiChat } from './AiChat'

describe('AiChat', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('ai-api-key', 'test-key')
  })

  it('默认显示对话空状态与输入框', () => {
    render(<AiChat />)

    expect(screen.getByText('开始新的对话')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('输入问题，按 Ctrl+Enter 发送')).toBeInTheDocument()
  })

  it('点击设置按钮后进入设置页', () => {
    render(<AiChat />)

    fireEvent.click(screen.getByRole('button', { name: 'AI 设置' }))

    expect(screen.getByText('AI 对话设置')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('https://api.anthropic.com/v1')).toBeInTheDocument()
  })

  it('启用 Agent 时显示任务空状态文案', () => {
    render(
      <AiChat
        agentConfig={{
          enabled: true,
          visionEnabled: false,
          autoExecute: false,
          autoConfirmSafeActions: false,
          includeScreenTree: false,
        }}
      />,
    )

    expect(screen.getByText('开始新的设备任务')).toBeInTheDocument()
    expect(screen.getByText('Agent 已启用：当前输入会观察投屏并生成设备动作。')).toBeInTheDocument()
  })
})
