import { describe, expect, it, vi } from 'vitest'
import { AgentRunner } from './agent-runner'
import { createAgentThread } from './agent-thread'
import type { ActionSafetyContext } from './action-safety-policy'
import type { ValidatedAgentAction } from './action-types'
import type { AgentDeviceSnapshot } from './device-agent-adapter'
import type { StreamTextRequest } from '../ai/ai-provider-types'

function snapshot(overrides: Partial<AgentDeviceSnapshot> = {}): AgentDeviceSnapshot {
  return {
    serial: 'device-1',
    label: 'Pixel',
    screenshot: { dataUrl: 'data:image/png;base64,abc', imageWidth: 540, imageHeight: 960 },
    device: { width: 1080, height: 1920 },
    currentApp: 'com.android.settings',
    packageName: 'com.android.settings',
    activity: '.Settings',
    ...overrides,
  }
}

function createRunner(output: string, options: {
  safety?: AgentRunner['evaluateSafety']
  snapshot?: AgentDeviceSnapshot
  execute?: (step: ValidatedAgentAction) => Promise<string>
  outputs?: string[]
  visionEnabled?: boolean
} = {}) {
  const thread = createAgentThread('检查当前页面')
  const adapter = {
    snapshot: vi.fn(async () => options.snapshot ?? snapshot()),
    execute: vi.fn(options.execute ?? (async () => 'executed')),
  }
  const provider = {
    streamText: vi.fn(async ({ onDelta }: StreamTextRequest) => {
      onDelta(options.outputs?.shift() ?? output)
    }),
  }
  const runner = new AgentRunner({
    thread,
    provider,
    config: { baseUrl: 'https://api.example.com/v1', apiKey: 'key', model: 'vision-model', visionEnabled: options.visionEnabled ?? true },
    adapter,
    evaluateSafety: options.safety,
  })

  return { runner, thread, adapter, provider }
}

describe('AgentRunner', () => {
  it('模型返回 done 时 thread 状态变为 completed', async () => {
    const { runner, thread } = createRunner('{"type":"done","summary":"已完成"}')

    const result = await runner.proposeNextStep('完成任务')

    expect(result.step.action).toEqual({ type: 'done', summary: '已完成' })
    expect(result.decision.kind).toBe('allow')
    expect(thread.status).toBe('completed')
    expect(thread.pendingStep).toBeNull()
    expect(thread.observations.at(-1)).toBe('已完成')
  })

  it('模型返回非法 JSON 时 thread 状态变为 error 且不执行 repair', async () => {
    const { runner, thread, adapter, provider } = createRunner('不是 JSON')

    await expect(runner.proposeNextStep('继续')).rejects.toThrow('无法解析 action JSON')

    expect(thread.status).toBe('error')
    expect(thread.error).toBe('无法解析 action JSON')
    expect(adapter.execute).not.toHaveBeenCalled()
    expect(provider.streamText).toHaveBeenCalledTimes(1)
  })

  it('同一 action 连续三次触发 loop guard 后状态变为 take_over', async () => {
    const { runner, thread } = createRunner('{"type":"note","message":"仍在设置页","reason":"观察"}')

    await runner.proposeNextStep('观察')
    await runner.proposeNextStep('观察')

    await expect(runner.proposeNextStep('观察')).rejects.toThrow('连续重复 action，需要人工接管')
    expect(thread.status).toBe('take_over')
    expect(thread.pendingStep).toBeNull()
  })

  it('safety 返回 confirm 时 step 进入 pendingConfirmation', async () => {
    const safety = vi.fn((_step, _context: ActionSafetyContext) => ({
      kind: 'confirm' as const,
      reason: '需要确认',
      matchedSignals: ['权限'],
    }))
    const { runner, thread } = createRunner('{"type":"tap","x":120,"y":240,"reason":"允许权限"}', { safety })

    const result = await runner.proposeNextStep('允许权限')

    expect(result.decision.kind).toBe('confirm')
    expect(thread.status).toBe('waiting_confirmation')
    expect(thread.pendingStep).toMatchObject({ action: { type: 'tap', x: 120, y: 240 } })
    expect(thread.pendingDecision?.reason).toBe('需要确认')
  })

  it('开启 screenTree 时请求控件树并把脱敏摘要加入 prompt', async () => {
    const { runner, adapter, provider } = createRunner('{"type":"done","summary":"已完成"}', {
      snapshot: snapshot({ screenTree: 'class=Button text=登录 content-desc=[已脱敏]' }),
    })

    await runner.proposeNextStep('观察页面', { includeScreenTree: true })

    expect(adapter.snapshot).toHaveBeenCalledWith({ includeScreenTree: true })
    const request = provider.streamText.mock.calls[0][0]
    expect(request.messages[0].content).toEqual([
      expect.objectContaining({ type: 'text', text: expect.stringContaining('控件摘要：class=Button text=登录 content-desc=[已脱敏]') }),
      { type: 'image', dataUrl: 'data:image/png;base64,abc', mediaType: 'image/png' },
    ])
  })

  it('请求 provider 时把截图作为 image content part 发送', async () => {
    const { runner, provider } = createRunner('{"type":"done","summary":"已完成"}')

    await runner.proposeNextStep('观察页面')

    const request = provider.streamText.mock.calls[0][0]
    expect(request.messages[0].content).toEqual([
      expect.objectContaining({ type: 'text', text: expect.stringContaining('截图尺寸：540x960') }),
      { type: 'image', dataUrl: 'data:image/png;base64,abc', mediaType: 'image/png' },
    ])
  })

  it('未开启视觉能力时拒绝请求截图和 provider', async () => {
    const { runner, thread, adapter, provider } = createRunner('{"type":"done","summary":"已完成"}', { visionEnabled: false })

    await expect(runner.proposeNextStep('观察页面')).rejects.toThrow('Agent 控制需要先确认模型支持图像输入')

    expect(thread.status).toBe('error')
    expect(thread.error).toBe('Agent 控制需要先确认模型支持图像输入')
    expect(adapter.snapshot).not.toHaveBeenCalled()
    expect(provider.streamText).not.toHaveBeenCalled()
  })

  it('用户确认后执行当前 pending step 并清空 pending', async () => {
    const safety = vi.fn(() => ({ kind: 'confirm' as const, reason: '需要确认', matchedSignals: [] }))
    const { runner, thread, adapter } = createRunner('{"type":"tap","x":120,"y":240,"reason":"打开设置"}', {
      safety,
      execute: async () => 'tap executed',
    })

    const proposal = await runner.proposeNextStep('打开设置')
    const result = await runner.executePendingStep({
      actionId: proposal.step.id,
      decision: 'confirm',
      confirmedByUser: true,
      issuedAt: 1,
    })

    expect(result).toBe('tap executed')
    expect(adapter.execute).toHaveBeenCalledOnce()
    expect(thread.status).toBe('idle')
    expect(thread.pendingStep).toBeNull()
    expect(thread.pendingDecision).toBeNull()
    expect(thread.observations.at(-1)).toBe('tap executed')
    expect(thread.steps.at(-1)?.result).toBe('tap executed')
  })

  it('执行失败时记录 observation 并进入 error，不继续请求下一步', async () => {
    const safety = vi.fn(() => ({ kind: 'allow' as const, reason: '允许', matchedSignals: [] }))
    const { runner, thread, adapter, provider } = createRunner('{"type":"wait","durationMs":500,"reason":"等待"}', {
      safety,
      execute: async () => { throw new Error('设备控制失败') },
    })

    const proposal = await runner.proposeNextStep('等待')

    await expect(runner.executePendingStep({
      actionId: proposal.step.id,
      decision: 'allow',
      confirmedByUser: false,
      issuedAt: 2,
    })).rejects.toThrow('设备控制失败')

    expect(adapter.execute).toHaveBeenCalledOnce()
    expect(provider.streamText).toHaveBeenCalledTimes(1)
    expect(thread.status).toBe('error')
    expect(thread.error).toBe('设备控制失败')
    expect(thread.observations.at(-1)).toBe('执行失败：设备控制失败')
  })

  it('confirm pending step 没有用户确认时拒绝执行', async () => {
    const safety = vi.fn(() => ({ kind: 'confirm' as const, reason: '需要确认', matchedSignals: [] }))
    const { runner, adapter } = createRunner('{"type":"tap","x":120,"y":240,"reason":"打开设置"}', { safety })

    const proposal = await runner.proposeNextStep('打开设置')

    await expect(runner.executePendingStep({
      actionId: proposal.step.id,
      decision: 'confirm',
      confirmedByUser: false,
      issuedAt: 3,
    })).rejects.toThrow('action 需要用户确认')
    expect(adapter.execute).not.toHaveBeenCalled()
  })

  it('自动执行遇到 confirm 停在 waiting_confirmation', async () => {
    const safety = vi.fn(() => ({ kind: 'confirm' as const, reason: '需要确认', matchedSignals: [] }))
    const { runner, thread, adapter } = createRunner('{"type":"tap","x":120,"y":240,"reason":"打开设置"}', { safety })

    const result = await runner.runAuto({ latestUserMessage: '打开设置', maxSteps: 10 })

    expect(result.stopReason).toBe('confirm')
    expect(thread.status).toBe('waiting_confirmation')
    expect(thread.pendingStep).toMatchObject({ action: { type: 'tap' } })
    expect(adapter.execute).not.toHaveBeenCalled()
  })

  it('开启普通确认自动确认时自动执行未命中敏感信号的 confirm action', async () => {
    const safety = vi.fn(() => ({ kind: 'confirm' as const, reason: '设备状态变更动作默认需要确认', matchedSignals: [] }))
    const outputs = [
      '{"type":"tap","x":120,"y":240,"reason":"打开设置"}',
      '{"type":"done","summary":"已完成"}',
    ]
    const { runner, thread, adapter } = createRunner(outputs[0], { safety, outputs })

    const result = await runner.runAuto({ latestUserMessage: '打开设置', maxSteps: 10, autoConfirmSafeActions: true })

    expect(result.stopReason).toBe('completed')
    expect(result.executedSteps).toBe(1)
    expect(adapter.execute).toHaveBeenCalledTimes(1)
    expect(thread.status).toBe('completed')
  })

  it('开启普通确认自动确认时仍停在命中敏感信号的 confirm action', async () => {
    const safety = vi.fn(() => ({ kind: 'confirm' as const, reason: '权限动作需要确认', matchedSignals: ['权限'] }))
    const { runner, thread, adapter } = createRunner('{"type":"tap","x":120,"y":240,"reason":"允许权限"}', { safety })

    const result = await runner.runAuto({ latestUserMessage: '允许权限', maxSteps: 10, autoConfirmSafeActions: true })

    expect(result.stopReason).toBe('confirm')
    expect(thread.status).toBe('waiting_confirmation')
    expect(adapter.execute).not.toHaveBeenCalled()
  })

  it('自动执行最多执行指定步数，超过后 take_over', async () => {
    const safety = vi.fn(() => ({ kind: 'allow' as const, reason: '允许', matchedSignals: [] }))
    const outputs = [
      '{"type":"wait","durationMs":500,"reason":"等待 1"}',
      '{"type":"wait","durationMs":500,"reason":"等待 2"}',
      '{"type":"wait","durationMs":500,"reason":"等待 3"}',
    ]
    const { runner, thread, adapter } = createRunner(outputs[0], { safety, outputs })

    const result = await runner.runAuto({ latestUserMessage: '等待', maxSteps: 2 })

    expect(result.stopReason).toBe('max_steps')
    expect(result.executedSteps).toBe(2)
    expect(adapter.execute).toHaveBeenCalledTimes(2)
    expect(thread.status).toBe('take_over')
    expect(thread.pendingStep).toBeNull()
  })

  it('自动执行后模型返回缺少 packageName 的 launch 时转为接管而不是错误', async () => {
    const safety = vi.fn(() => ({ kind: 'allow' as const, reason: '允许', matchedSignals: [] }))
    const outputs = [
      '{"type":"tap","x":120,"y":240,"reason":"打开应用图标"}',
      '{"type":"launch","packageName":"","reason":"应用已经打开，尝试按名称启动"}',
    ]
    const { runner, thread, adapter } = createRunner(outputs[0], { safety, outputs })

    const result = await runner.runAuto({ latestUserMessage: '打开应用并完成操作', maxSteps: 10 })

    expect(result.stopReason).toBe('take_over')
    expect(result.executedSteps).toBe(1)
    expect(adapter.execute).toHaveBeenCalledTimes(1)
    expect(thread.status).toBe('take_over')
    expect(thread.error).toBe('packageName 必须是非空字符串')
    expect(thread.observations.at(-1)).toContain('模型返回的动作参数无效')
  })

  it('自动执行同一动作连续重复触发 loop guard', async () => {
    const safety = vi.fn(() => ({ kind: 'allow' as const, reason: '允许', matchedSignals: [] }))
    const { runner, thread, adapter } = createRunner('{"type":"note","message":"仍在设置页","reason":"观察"}', { safety })

    const result = await runner.runAuto({ latestUserMessage: '观察', maxSteps: 10 })

    expect(result.stopReason).toBe('loop_guard')
    expect(adapter.execute).toHaveBeenCalledTimes(2)
    expect(thread.status).toBe('take_over')
  })
})
