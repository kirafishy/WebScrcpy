import type { ValidatedAgentAction } from './action-types'

export type SafetyDecisionKind = 'allow' | 'confirm' | 'block' | 'take_over'

export interface SafetyDecision {
  kind: SafetyDecisionKind
  reason: string
  matchedSignals: string[]
}

export interface ActionSafetyContext {
  screenText?: string
  taskText?: string
}

export interface ActionExecutionPermit {
  actionId: string
  decision: Extract<SafetyDecisionKind, 'allow' | 'confirm'>
  confirmedByUser: boolean
  issuedAt: number
}

const BLOCK_SIGNALS = ['支付', '下单', '转账', '提现', '充值']
const TAKE_OVER_SIGNALS = ['验证码', '密码', 'captcha', '2FA', '登录']
const CONFIRM_SIGNALS = ['删除', '卸载', '清空', '重置', '禁用', '允许', '权限', '隐私', '账号安全', '订单']

export function evaluateActionSafety(step: ValidatedAgentAction, context: ActionSafetyContext): SafetyDecision {
  const text = `${step.action.type} ${'reason' in step.action ? step.action.reason : ''} ${context.screenText ?? ''} ${context.taskText ?? ''}`

  const block = matchSignals(text, BLOCK_SIGNALS)
  if (block.length) return { kind: 'block', reason: '支付、交易或资金动作禁止自动执行', matchedSignals: block }

  const takeOver = matchSignals(text, TAKE_OVER_SIGNALS)
  if (takeOver.length) return { kind: 'take_over', reason: '登录、密码或验证码需要人工接管', matchedSignals: takeOver }

  const confirm = matchSignals(text, CONFIRM_SIGNALS)
  if (confirm.length) return { kind: 'confirm', reason: '该动作可能影响权限、隐私或数据，需要确认', matchedSignals: confirm }

  if ('risk' in step.action && step.action.risk === 'sensitive') {
    return { kind: 'confirm', reason: '模型标记该动作为敏感动作', matchedSignals: ['risk:sensitive'] }
  }

  if (step.action.type === 'note' || step.action.type === 'done' || step.action.type === 'wait') {
    return { kind: 'allow', reason: '只读或短等待动作', matchedSignals: [] }
  }

  return { kind: 'confirm', reason: '设备状态变更动作默认需要确认', matchedSignals: [] }
}

function matchSignals(text: string, signals: string[]): string[] {
  const lowerText = text.toLowerCase()
  return signals.filter((signal) => lowerText.includes(signal.toLowerCase()))
}

