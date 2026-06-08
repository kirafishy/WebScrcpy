import type { SafetyDecision } from '../agent/action-safety-policy'
import type { ValidatedAgentAction } from '../agent/action-types'
import type { AgentDeviceTarget } from '../agent/device-agent-adapter'
import { useState } from 'react'
import { AgentStepCard } from './AgentStepCard'
import { SensitiveActionDialog } from './SensitiveActionDialog'

interface AgentControlPanelProps {
  target?: AgentDeviceTarget
  unavailableReason: string
  pendingStep?: ValidatedAgentAction | null
  pendingDecision?: SafetyDecision | null
  busy?: boolean
  onGenerateNext?: () => void
  onExecute?: () => void
  onConfirm?: () => void
  onStop?: () => void
  autoExecute?: boolean
  onAutoExecuteChange?: (enabled: boolean) => void
  autoConfirmSafeActions?: boolean
  onAutoConfirmSafeActionsChange?: (enabled: boolean) => void
  includeScreenTree?: boolean
  onIncludeScreenTreeChange?: (enabled: boolean) => void
  task?: string
  onTaskChange?: (task: string) => void
  error?: string | null
}

export function AgentControlPanel({
  target,
  unavailableReason,
  pendingStep,
  pendingDecision,
  busy = false,
  onGenerateNext,
  onExecute,
  onConfirm,
  onStop,
  autoExecute,
  onAutoExecuteChange,
  autoConfirmSafeActions,
  onAutoConfirmSafeActionsChange,
  includeScreenTree,
  onIncludeScreenTreeChange,
  task,
  onTaskChange,
  error,
}: AgentControlPanelProps) {
  const [localAutoExecute, setLocalAutoExecute] = useState(false)
  const [localAutoConfirmSafeActions, setLocalAutoConfirmSafeActions] = useState(false)
  const [localIncludeScreenTree, setLocalIncludeScreenTree] = useState(false)
  const [localTask, setLocalTask] = useState('')
  const autoExecuteEnabled = autoExecute ?? localAutoExecute
  const autoConfirmSafeActionsEnabled = autoConfirmSafeActions ?? localAutoConfirmSafeActions
  const screenTreeEnabled = includeScreenTree ?? localIncludeScreenTree
  const taskValue = task ?? localTask

  function handleAutoExecuteChange(enabled: boolean) {
    if (autoExecute === undefined) setLocalAutoExecute(enabled)
    onAutoExecuteChange?.(enabled)
  }

  function handleAutoConfirmSafeActionsChange(enabled: boolean) {
    if (autoConfirmSafeActions === undefined) setLocalAutoConfirmSafeActions(enabled)
    onAutoConfirmSafeActionsChange?.(enabled)
  }

  function handleIncludeScreenTreeChange(enabled: boolean) {
    if (includeScreenTree === undefined) setLocalIncludeScreenTree(enabled)
    onIncludeScreenTreeChange?.(enabled)
  }

  function handleTaskChange(value: string) {
    if (task === undefined) setLocalTask(value)
    onTaskChange?.(value)
  }

  if (!target) {
    return <p className="ai-agent-gate">{unavailableReason}</p>
  }

  return (
    <div className="agent-control-panel">
      <div className="agent-control-panel__target">
        <span>目标设备：{target.label} ({target.serial})</span>
      </div>
      <label className="agent-task-field">
        Agent 任务
        <textarea
          value={taskValue}
          onChange={(event) => handleTaskChange(event.target.value)}
          rows={2}
        />
      </label>
      {error && <p className="agent-error" role="alert">{error}</p>}
      <div className="agent-control-panel__actions">
        <button type="button" className="agent-secondary-btn" onClick={onGenerateNext} disabled={busy}>
          生成下一步
        </button>
        {busy && (
          <button type="button" className="agent-secondary-btn" onClick={onStop}>
            停止
          </button>
        )}
      </div>
      <label className="agent-auto-toggle">
        <input
          type="checkbox"
          aria-label="自动执行"
          checked={autoExecuteEnabled}
          onChange={(event) => handleAutoExecuteChange(event.target.checked)}
        />
        自动执行
        <span>敏感动作会停止</span>
      </label>
      <label className="agent-auto-toggle">
        <input
          type="checkbox"
          aria-label="自动确认普通确认动作"
          checked={autoConfirmSafeActionsEnabled}
          disabled={!autoExecuteEnabled}
          onChange={(event) => handleAutoConfirmSafeActionsChange(event.target.checked)}
        />
        自动确认普通确认动作
        <span>高风险动作仍会停止</span>
      </label>
      <label className="agent-auto-toggle">
        <input
          type="checkbox"
          aria-label="发送脱敏控件文本上下文"
          checked={screenTreeEnabled}
          onChange={(event) => handleIncludeScreenTreeChange(event.target.checked)}
        />
        发送脱敏控件文本上下文
      </label>
      {pendingStep && pendingDecision && (
        <>
          <AgentStepCard step={pendingStep} decision={pendingDecision} onExecute={onExecute} />
          <SensitiveActionDialog step={pendingStep} decision={pendingDecision} target={target} onConfirm={onConfirm} />
        </>
      )}
    </div>
  )
}
