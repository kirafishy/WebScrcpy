import { describe, expect, it, vi } from 'vitest'
import { ActionToolRegistry } from './action-tool-registry'
import { evaluateActionSafety } from './action-safety-policy'
import type { ValidatedAgentAction } from './action-types'

function step(action: ValidatedAgentAction['action']): ValidatedAgentAction {
  return { id: 'act_1', action }
}

describe('evaluateActionSafety', () => {
  it('敏感上下文返回 confirm、block 或 take_over', () => {
    expect(evaluateActionSafety(step({ type: 'tap', x: 10, y: 20, reason: '确认支付' }), { screenText: '确认支付 100 元' }).kind).toBe('block')
    expect(evaluateActionSafety(step({ type: 'tap', x: 10, y: 20, reason: '输入验证码' }), { screenText: '请输入验证码' }).kind).toBe('take_over')
    expect(evaluateActionSafety(step({ type: 'tap', x: 10, y: 20, reason: '允许权限' }), { screenText: '允许访问相册' }).kind).toBe('confirm')
  })

  it('模型标记 sensitive 的 tap 不能 allow', () => {
    const decision = evaluateActionSafety(step({ type: 'tap', x: 10, y: 20, reason: '点按钮', risk: 'sensitive' }), {})

    expect(decision.kind).toBe('confirm')
  })

  it('note、done 和短 wait 可以 allow', () => {
    expect(evaluateActionSafety(step({ type: 'note', message: '观察', reason: '记录' }), {}).kind).toBe('allow')
    expect(evaluateActionSafety(step({ type: 'done', summary: '完成' }), {}).kind).toBe('allow')
    expect(evaluateActionSafety(step({ type: 'wait', durationMs: 500, reason: '等待' }), {}).kind).toBe('allow')
  })
})

describe('ActionToolRegistry', () => {
  it('没有 permit 时拒绝执行', async () => {
    const adapter = { execute: vi.fn() }
    const registry = new ActionToolRegistry(adapter)

    await expect(registry.execute(step({ type: 'note', message: '观察', reason: '记录' }))).rejects.toThrow('缺少 action 执行许可')
    expect(adapter.execute).not.toHaveBeenCalled()
  })

  it('confirm 决策必须经过用户确认后才能执行', async () => {
    const adapter = { execute: vi.fn(async () => 'ok') }
    const registry = new ActionToolRegistry(adapter)
    const pending = step({ type: 'tap', x: 10, y: 20, reason: '点按钮' })

    await expect(registry.execute(pending, {
      actionId: 'act_1',
      decision: 'confirm',
      confirmedByUser: false,
      issuedAt: 1,
    })).rejects.toThrow('action 需要用户确认')

    await expect(registry.execute(pending, {
      actionId: 'act_1',
      decision: 'confirm',
      confirmedByUser: true,
      issuedAt: 2,
    })).resolves.toBe('ok')
  })
})
