import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AiChat, type AgentChatConfig } from './AiChat'
import type { StreamTextRequest } from '../ai/ai-provider-types'
import type { AgentDeviceTarget } from '../agent/device-agent-adapter'
import type { SafetyDecision } from '../agent/action-safety-policy'
import type { ValidatedAgentAction } from '../agent/action-types'

function createAgentTarget(): AgentDeviceTarget {
  const controller = {
    injectTouch: vi.fn(),
    injectKeycode: vi.fn(),
    injectScroll: vi.fn(),
    injectText: vi.fn(),
    setScreenPower: vi.fn(),
    backOrScreenOn: vi.fn(),
    resetVideo: vi.fn(),
    setClipboard: vi.fn(),
    rotateDevice: vi.fn(),
  }
  const canvas = document.createElement('canvas')
  canvas.width = 300
  canvas.height = 150
  canvas.toDataURL = vi.fn(() => 'data:image/png;base64,abc')

  return {
    serial: 'device-1',
    label: 'Pixel',
    session: {
      state: 'streaming',
      getResolution: vi.fn(() => ({ width: 1080, height: 1920 })),
      getController: vi.fn(() => controller),
      pressKey: vi.fn(),
      setDeviceClipboard: vi.fn(),
    },
    canvas,
    connection: { shell: vi.fn(async () => 'mCurrentFocus=Window{abc u0 com.android.settings/.Settings}\nPhysical size: 1080x1920') },
  }
}

const tapStep: ValidatedAgentAction = {
  id: 'act_1',
  action: { type: 'tap', x: 120, y: 240, reason: '打开设置', risk: 'medium' },
}

const confirmDecision: SafetyDecision = {
  kind: 'confirm',
  reason: '设备状态变更动作默认需要确认',
  matchedSignals: [],
}

function enabledAgentConfig(overrides: Partial<AgentChatConfig> = {}): AgentChatConfig {
  return {
    enabled: true,
    visionEnabled: true,
    autoExecute: false,
    autoConfirmSafeActions: false,
    includeScreenTree: false,
    ...overrides,
  }
}

describe('AiChat', () => {
  beforeEach(() => {
    localStorage.clear()
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('保留普通对话空态、清空按钮和输入区', () => {
    localStorage.setItem('ai-api-key', 'test-key')

    render(<AiChat />)

    expect(screen.getByText('开始对话…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '清空对话' })).toBeDisabled()
    expect(screen.getByPlaceholderText('输入问题，按 Ctrl+Enter 发送')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'AI 设置' })).toBeInTheDocument()
  })

  it('Agent 已启用但未确认视觉能力时，发送后提示 gate 文案', async () => {
    localStorage.setItem('ai-api-key', 'test-key')

    render(<AiChat agentConfig={enabledAgentConfig({ visionEnabled: false })} />)

    fireEvent.change(screen.getByPlaceholderText('输入 Agent 任务，按 Ctrl+Enter 发送'), { target: { value: '打开设置' } })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(await screen.findByText('Agent 控制需要先在左栏设置中确认当前模型支持图像输入。')).toBeInTheDocument()
  })

  it('Agent 已启用且目标不可用时显示外部原因', async () => {
    localStorage.setItem('ai-api-key', 'test-key')

    render(
      <AiChat
        agentConfig={enabledAgentConfig()}
        agentTargetUnavailableReason="请选择当前投屏设备。"
      />,
    )

    fireEvent.change(screen.getByPlaceholderText('输入 Agent 任务，按 Ctrl+Enter 发送'), { target: { value: '打开设置' } })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(await screen.findByText('请选择当前投屏设备。')).toBeInTheDocument()
  })

  it('传入 pending action 时展示预览和确认按钮', () => {
    localStorage.setItem('ai-api-key', 'test-key')

    render(
      <AiChat
        agentConfig={enabledAgentConfig()}
        agentDeviceTarget={createAgentTarget()}
        scrcpyState="streaming"
        pendingAgentStep={tapStep}
        pendingAgentDecision={confirmDecision}
      />,
    )

    expect(screen.getAllByText('点击 (120, 240)').length).toBeGreaterThan(0)
    expect(screen.getByText('动作理由：打开设置')).toBeInTheDocument()
    expect(screen.getByText('安全决策：confirm')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '确认执行' })).toBeInTheDocument()
  })

  it('agentBusy 时点击停止会调用停止回调', () => {
    localStorage.setItem('ai-api-key', 'test-key')
    const onStop = vi.fn()

    render(
      <AiChat
        agentConfig={enabledAgentConfig()}
        agentDeviceTarget={createAgentTarget()}
        scrcpyState="streaming"
        onStopAgent={onStop}
        agentBusy
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '停止' }))
    expect(onStop).toHaveBeenCalledOnce()
  })

  it('生成下一步后显示 Agent 回复和待执行动作', async () => {
    localStorage.setItem('ai-api-key', 'test-key')
    const provider = {
      streamText: vi.fn(async ({ onDelta }: StreamTextRequest) => {
        onDelta('{"type":"tap","x":150,"y":75,"reason":"打开设置"}')
      }),
    }

    render(
      <AiChat
        agentConfig={enabledAgentConfig()}
        agentDeviceTarget={createAgentTarget()}
        scrcpyState="streaming"
        agentProvider={provider}
      />,
    )

    fireEvent.change(screen.getByPlaceholderText('输入 Agent 任务，按 Ctrl+Enter 发送'), { target: { value: '打开设置' } })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(await screen.findByText(/Agent 回复：/)).toBeInTheDocument()
    expect((await screen.findAllByText('点击 (150, 75)')).length).toBeGreaterThan(0)
  })

  it('点击清空对话会清掉历史消息', async () => {
    localStorage.setItem('ai-api-key', 'test-key')
    const provider = {
      streamText: vi.fn(async ({ onDelta }: StreamTextRequest) => {
        onDelta('{"type":"done","summary":"已完成"}')
      }),
    }

    render(
      <AiChat
        agentConfig={enabledAgentConfig()}
        agentDeviceTarget={createAgentTarget()}
        scrcpyState="streaming"
        agentProvider={provider}
      />,
    )

    fireEvent.change(screen.getByPlaceholderText('输入 Agent 任务，按 Ctrl+Enter 发送'), { target: { value: '观察当前页面' } })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    await screen.findByText(/Agent 回复：/)
    fireEvent.click(screen.getByRole('button', { name: '清空对话' }))

    await waitFor(() => {
      expect(screen.getByText('开始对话…')).toBeInTheDocument()
      expect(screen.queryByText(/Agent 回复：/)).not.toBeInTheDocument()
    })
  })
})
