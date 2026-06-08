import type { SafetyDecision } from '../agent/action-safety-policy'
import type { ValidatedAgentAction } from '../agent/action-types'
import type { AgentDeviceTarget } from '../agent/device-agent-adapter'
import { previewAgentAction } from '../agent/action-preview'

interface SensitiveActionDialogProps {
  step: ValidatedAgentAction
  decision: SafetyDecision
  target: AgentDeviceTarget
  onConfirm?: () => void
}

export function SensitiveActionDialog({ step, decision, target, onConfirm }: SensitiveActionDialogProps) {
  if (decision.kind !== 'confirm') return null

  return (
    <div className="agent-sensitive-dialog" role="dialog" aria-label="确认敏感动作">
      <div className="agent-sensitive-dialog__header">
        <h4>确认敏感动作</h4>
        <span>{target.label} ({target.serial})</span>
      </div>
      <p>{decision.reason}</p>
      <p className="agent-sensitive-dialog__preview">{previewAgentAction(step.action)}</p>
      <pre className="agent-sensitive-dialog__json">{JSON.stringify(step.action, null, 2)}</pre>
      <button type="button" className="agent-primary-btn" onClick={onConfirm}>
        确认执行
      </button>
    </div>
  )
}
