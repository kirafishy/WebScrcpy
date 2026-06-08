import type { AiProviderConfig, StreamTextRequest } from '../ai/ai-provider-types'
import type { SafetyDecision, ActionSafetyContext } from './action-safety-policy'
import { evaluateActionSafety } from './action-safety-policy'
import { parseAgentAction } from './action-parser'
import type { ValidatedAgentAction } from './action-types'
import { validateAgentAction } from './action-validation'
import type { ActionExecutionPermit } from './action-safety-policy'
import { ActionToolRegistry, type AgentActionExecutor } from './action-tool-registry'
import { buildAgentPromptContext } from './context-builder'
import type { AgentDeviceSnapshot, AgentSnapshotOptions } from './device-agent-adapter'
import type { AgentThread } from './agent-thread'

export interface AgentProvider {
  streamText(request: StreamTextRequest): Promise<void>
}

export interface AgentSnapshotSource extends AgentActionExecutor {
  snapshot(options?: AgentSnapshotOptions): Promise<AgentDeviceSnapshot>
}

export interface AgentProposeOptions {
  includeScreenTree?: boolean
  signal?: AbortSignal
}

export interface AgentRunnerOptions {
  thread: AgentThread
  provider: AgentProvider
  config: AiProviderConfig
  adapter: AgentSnapshotSource
  evaluateSafety?: (step: ValidatedAgentAction, context: ActionSafetyContext) => SafetyDecision
}

export interface AgentProposalResult {
  step: ValidatedAgentAction
  decision: SafetyDecision
  snapshot: AgentDeviceSnapshot
  modelOutput: string
}

export interface AgentAutoRunOptions {
  latestUserMessage: string
  maxSteps?: number
  includeScreenTree?: boolean
  autoConfirmSafeActions?: boolean
  signal?: AbortSignal
}

export type AgentAutoRunStopReason = 'completed' | 'confirm' | 'block' | 'take_over' | 'loop_guard' | 'max_steps' | 'error'

export interface AgentAutoRunResult {
  executedSteps: number
  stopReason: AgentAutoRunStopReason
}

const SAFETY_RULES = [
  '只返回一个 canonical JSON action',
  '支付、登录、验证码、删除、权限和隐私相关动作必须停止或等待用户确认',
  '不要输出自然语言解释，reason 字段写入动作理由',
]

export class AgentRunner {
  readonly evaluateSafety: (step: ValidatedAgentAction, context: ActionSafetyContext) => SafetyDecision

  private readonly thread: AgentThread
  private readonly provider: AgentProvider
  private readonly config: AiProviderConfig
  private readonly adapter: AgentSnapshotSource

  constructor(options: AgentRunnerOptions) {
    this.thread = options.thread
    this.provider = options.provider
    this.config = options.config
    this.adapter = options.adapter
    this.evaluateSafety = options.evaluateSafety ?? evaluateActionSafety
  }

  async proposeNextStep(latestUserMessage: string, options: AgentProposeOptions = {}): Promise<AgentProposalResult> {
    this.thread.status = 'observing'
    this.thread.error = null
    this.thread.pendingStep = null
    this.thread.pendingDecision = null

    if (!this.config.visionEnabled) {
      const error = new Error('Agent 控制需要先确认模型支持图像输入')
      this.thread.error = error.message
      this.thread.status = 'error'
      throw error
    }

    try {
      const snapshot = await this.adapter.snapshot({ includeScreenTree: options.includeScreenTree })
      let output = ''
      await this.provider.streamText({
        config: this.config,
        signal: options.signal,
        onDelta: (text) => {
          output += text
        },
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: buildAgentPromptContext({
                  task: this.thread.task,
                  latestUserMessage,
                  currentApp: snapshot.currentApp,
                  packageName: snapshot.packageName,
                  activity: snapshot.activity,
                  screenshot: snapshot.screenshot,
                  recentSteps: this.thread.observations.slice(-5),
                  safetyRules: SAFETY_RULES,
                  screenTree: snapshot.screenTree,
                  includeScreenTree: options.includeScreenTree,
                }),
              },
              { type: 'image', dataUrl: snapshot.screenshot.dataUrl, mediaType: 'image/png' },
            ],
          },
        ],
      })

      const rawAction = parseAgentAction(output)
      let step: ValidatedAgentAction
      try {
        step = validateAgentAction(rawAction, snapshot.screenshot)
      } catch (error) {
        return this.recordInvalidActionProposal(snapshot, output, error)
      }
      this.applyLoopGuard(step)
      const decision = this.evaluateSafety(step, {
        taskText: `${this.thread.task} ${latestUserMessage}`,
        screenText: `${snapshot.currentApp} ${snapshot.packageName} ${snapshot.activity}`,
      })

      this.recordProposal(step, decision)
      return { step, decision, snapshot, modelOutput: output }
    } catch (error) {
      this.thread.error = error instanceof Error ? error.message : String(error)
      this.thread.status = error instanceof LoopGuardError ? 'take_over' : 'error'
      throw error
    }
  }

  async executePendingStep(permit: ActionExecutionPermit): Promise<string> {
    const step = this.thread.pendingStep
    const decision = this.thread.pendingDecision
    if (!step || !decision) throw new Error('没有待执行 action')
    if (decision.kind !== 'allow' && decision.kind !== 'confirm') throw new Error('当前 action 不允许执行')
    if (permit.decision !== decision.kind) throw new Error('action 执行许可不匹配')

    this.thread.status = 'executing'
    try {
      const result = await new ActionToolRegistry(this.adapter).execute(step, permit)
      this.thread.observations.push(result)
      const record = findStepRecord(this.thread.steps, step.id)
      if (record) record.result = result
      this.thread.pendingStep = null
      this.thread.pendingDecision = null
      this.thread.status = 'idle'
      return result
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.thread.error = message
      this.thread.status = 'error'
      this.thread.observations.push(`执行失败：${message}`)
      throw error
    }
  }

  async runAuto({ latestUserMessage, maxSteps = 10, includeScreenTree, autoConfirmSafeActions, signal }: AgentAutoRunOptions): Promise<AgentAutoRunResult> {
    let executedSteps = 0

    while (executedSteps < maxSteps) {
      let proposal: AgentProposalResult
      try {
        proposal = await this.proposeNextStep(latestUserMessage, { includeScreenTree, signal })
      } catch (error) {
        return { executedSteps, stopReason: error instanceof LoopGuardError ? 'loop_guard' : 'error' }
      }

      if (proposal.step.action.type === 'done') return { executedSteps, stopReason: 'completed' }
      if (proposal.decision.kind === 'confirm' && !canAutoConfirm(proposal.decision, autoConfirmSafeActions)) {
        return { executedSteps, stopReason: 'confirm' }
      }
      if (proposal.decision.kind === 'block') return { executedSteps, stopReason: 'block' }
      if (proposal.decision.kind === 'take_over') return { executedSteps, stopReason: 'take_over' }

      await this.executePendingStep({
        actionId: proposal.step.id,
        decision: proposal.decision.kind === 'confirm' ? 'confirm' : 'allow',
        confirmedByUser: proposal.decision.kind === 'confirm',
        issuedAt: Date.now(),
      })
      executedSteps += 1
    }

    this.thread.status = 'take_over'
    this.thread.pendingStep = null
    this.thread.pendingDecision = null
    return { executedSteps, stopReason: 'max_steps' }
  }

  private recordInvalidActionProposal(snapshot: AgentDeviceSnapshot, modelOutput: string, error: unknown): AgentProposalResult {
    const message = error instanceof Error ? error.message : String(error)
    const step: ValidatedAgentAction = {
      id: 'invalid_action',
      action: { type: 'take_over', reason: `模型返回的动作参数无效：${message}` },
    }
    const decision: SafetyDecision = {
      kind: 'take_over',
      reason: '模型返回的动作参数无效，需要人工接管',
      matchedSignals: ['invalid_action'],
    }

    this.thread.error = message
    this.thread.observations.push(`模型返回的动作参数无效：${message}`)
    this.recordProposal(step, decision)
    return { step, decision, snapshot, modelOutput }
  }

  private recordProposal(step: ValidatedAgentAction, decision: SafetyDecision): void {
    this.thread.steps.push({ step, decision })

    if (step.action.type === 'done') {
      this.thread.observations.push(step.action.summary)
      this.thread.status = 'completed'
      return
    }

    if (step.action.type === 'take_over' || decision.kind === 'take_over') {
      this.thread.status = 'take_over'
      return
    }

    if (decision.kind === 'block') {
      this.thread.status = 'take_over'
      return
    }

    if (decision.kind === 'confirm') {
      this.thread.pendingStep = step
      this.thread.pendingDecision = decision
      this.thread.status = 'waiting_confirmation'
      return
    }

    this.thread.pendingStep = step
    this.thread.pendingDecision = decision
    this.thread.status = 'idle'
  }

  private applyLoopGuard(step: ValidatedAgentAction): void {
    const fingerprint = fingerprintAction(step)
    if (fingerprint === this.thread.lastActionFingerprint) {
      this.thread.repeatedActionCount += 1
    } else {
      this.thread.lastActionFingerprint = fingerprint
      this.thread.repeatedActionCount = 1
    }

    if (this.thread.repeatedActionCount >= 3) {
      this.thread.status = 'take_over'
      this.thread.pendingStep = null
      this.thread.pendingDecision = null
      throw new LoopGuardError('连续重复 action，需要人工接管')
    }
  }
}

class LoopGuardError extends Error {}

function findStepRecord<T extends { step: ValidatedAgentAction }>(records: T[], stepId: string): T | undefined {
  for (let index = records.length - 1; index >= 0; index--) {
    if (records[index].step.id === stepId) return records[index]
  }
  return undefined
}

function fingerprintAction(step: ValidatedAgentAction): string {
  return JSON.stringify(step.action)
}

function canAutoConfirm(decision: SafetyDecision, enabled?: boolean): boolean {
  return enabled === true && decision.kind === 'confirm' && decision.matchedSignals.length === 0
}
