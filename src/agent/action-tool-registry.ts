import type { ActionExecutionPermit } from './action-safety-policy'
import type { ValidatedAgentAction } from './action-types'

export interface AgentActionExecutor {
  execute(step: ValidatedAgentAction): Promise<string>
}

export class ActionToolRegistry {
  constructor(private readonly executor: AgentActionExecutor) {}

  async execute(step: ValidatedAgentAction, permit?: ActionExecutionPermit): Promise<string> {
    if (!permit) throw new Error('缺少 action 执行许可')
    if (permit.actionId !== step.id) throw new Error('action 执行许可不匹配')
    if (permit.decision === 'confirm' && !permit.confirmedByUser) throw new Error('action 需要用户确认')

    return this.executor.execute(step)
  }
}

