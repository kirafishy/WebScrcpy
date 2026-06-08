import type { SafetyDecision } from './action-safety-policy'
import type { ValidatedAgentAction } from './action-types'

export type AgentThreadStatus = 'idle' | 'observing' | 'waiting_confirmation' | 'executing' | 'completed' | 'take_over' | 'error'

export interface AgentThreadStepRecord {
  step: ValidatedAgentAction
  decision: SafetyDecision
  result?: string
}

export interface AgentThread {
  id: string
  task: string
  status: AgentThreadStatus
  steps: AgentThreadStepRecord[]
  observations: string[]
  pendingStep: ValidatedAgentAction | null
  pendingDecision: SafetyDecision | null
  error: string | null
  lastActionFingerprint: string | null
  repeatedActionCount: number
}

let nextThreadId = 1

export function createAgentThread(task: string): AgentThread {
  return {
    id: `agent_thread_${nextThreadId++}`,
    task,
    status: 'idle',
    steps: [],
    observations: [],
    pendingStep: null,
    pendingDecision: null,
    error: null,
    lastActionFingerprint: null,
    repeatedActionCount: 0,
  }
}
