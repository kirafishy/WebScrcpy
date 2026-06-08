import type { SafetyDecision } from '../agent/action-safety-policy'
import type { ValidatedAgentAction } from '../agent/action-types'
import { previewAgentAction } from '../agent/action-preview'

interface AgentStepCardProps {
  step: ValidatedAgentAction
  decision: SafetyDecision
  onExecute?: () => void
}

export function AgentStepCard({ step, decision, onExecute }: AgentStepCardProps) {
  const reason = 'reason' in step.action ? step.action.reason : '无'
  const risk = 'risk' in step.action ? step.action.risk ?? 'low' : 'low'
  const canExecute = decision.kind === 'allow'

  return (
    <article className="agent-step-card" aria-label="Agent 动作预览">
      <div className="agent-step-card__header">
        <span className="agent-step-card__type">{step.action.type}</span>
        <span className={`agent-step-card__decision agent-step-card__decision--${decision.kind}`}>安全决策：{decision.kind}</span>
      </div>
      <p className="agent-step-card__preview">{previewAgentAction(step.action)}</p>
      <p className="agent-step-card__meta">动作理由：{reason}</p>
      <p className="agent-step-card__meta">风险：{risk}</p>
      <p className="agent-step-card__reason">{decision.reason}</p>
      {canExecute && (
        <button type="button" className="agent-primary-btn" onClick={onExecute}>
          执行
        </button>
      )}
    </article>
  )
}
