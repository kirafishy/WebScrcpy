import { Bot, Send, Settings, User, Square, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AiProviderClient } from '../ai/ai-provider-client'
import type { SafetyDecision } from '../agent/action-safety-policy'
import type { ValidatedAgentAction } from '../agent/action-types'
import { DeviceAgentAdapter, type AgentDeviceTarget } from '../agent/device-agent-adapter'
import { AgentRunner, type AgentProvider } from '../agent/agent-runner'
import { createAgentThread, type AgentThread } from '../agent/agent-thread'
import type { ScrcpyState } from '../scrcpy/types'
import { AgentStepCard } from './AgentStepCard'
import { SensitiveActionDialog } from './SensitiveActionDialog'

interface Message { role: 'user' | 'assistant'; content: string; time?: string }

export interface AgentChatConfig {
  enabled: boolean
  visionEnabled: boolean
  autoExecute: boolean
  autoConfirmSafeActions: boolean
  includeScreenTree: boolean
}

interface AiChatProps {
  agentDeviceTarget?: AgentDeviceTarget
  agentTargetUnavailableReason?: string
  scrcpyState?: ScrcpyState
  agentConfig?: AgentChatConfig
  pendingAgentStep?: ValidatedAgentAction | null
  pendingAgentDecision?: SafetyDecision | null
  agentBusy?: boolean
  onExecuteAgentStep?: () => void
  onConfirmAgentStep?: () => void
  onStopAgent?: () => void
  agentProvider?: AgentProvider
}

const aiClient = new AiProviderClient()
const AGENT_MAX_AUTO_STEPS = 10

function nowHHMM() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function defaultAgentConfig(): AgentChatConfig {
  return {
    enabled: false,
    visionEnabled: false,
    autoExecute: false,
    autoConfirmSafeActions: false,
    includeScreenTree: false,
  }
}

export function AiChat({
  agentDeviceTarget,
  agentTargetUnavailableReason,
  scrcpyState = 'idle',
  agentConfig = defaultAgentConfig(),
  pendingAgentStep,
  pendingAgentDecision,
  agentBusy = false,
  onExecuteAgentStep,
  onConfirmAgentStep,
  onStopAgent,
  agentProvider,
}: AiChatProps = {}) {
  const [baseUrl, setBaseUrl] = useState(() => localStorage.getItem('ai-base-url') ?? 'https://api.anthropic.com/v1')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('ai-api-key') ?? '')
  const [model, setModel] = useState(() => localStorage.getItem('ai-model') ?? '')
  const [models, setModels] = useState<string[]>([])
  const [showSettings, setShowSettings] = useState(!localStorage.getItem('ai-api-key'))
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [modelsError, setModelsError] = useState<string | null>(null)
  const [internalAgentStep, setInternalAgentStep] = useState<ValidatedAgentAction | null>(null)
  const [internalAgentDecision, setInternalAgentDecision] = useState<SafetyDecision | null>(null)
  const [agentError, setAgentError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const agentAbortRef = useRef<AbortController | null>(null)
  const agentThreadRef = useRef<AgentThread | null>(null)
  const messagesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (messagesRef.current && typeof messagesRef.current.scrollTo === 'function') {
      messagesRef.current.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' })
    }
  }, [messages, internalAgentStep, internalAgentDecision])

  async function fetchModels() {
    if (!apiKey) return
    setModelsError(null)
    try {
      const list = await aiClient.fetchModels({ baseUrl, apiKey, model })
      setModels(list)
      if (!model && list.length) setModel(list[0])
    } catch (e) {
      setModelsError(`获取模型列表失败: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  function saveSettings() {
    localStorage.setItem('ai-base-url', baseUrl)
    localStorage.setItem('ai-api-key', apiKey)
    localStorage.setItem('ai-model', model)
    setShowSettings(false)
  }

  function clearConversation() {
    abortRef.current?.abort()
    abortRef.current = null
    agentAbortRef.current?.abort()
    agentAbortRef.current = null
    setLoading(false)
    setMessages([])
    setInput('')
    setInternalAgentStep(null)
    setInternalAgentDecision(null)
    setAgentError(null)
    agentThreadRef.current = null
  }

  function appendMessage(role: Message['role'], content: string) {
    setMessages((prev) => [...prev, { role, content, time: nowHHMM() }])
  }

  function updateLastAssistant(content: string) {
    setMessages((prev) => {
      const next = [...prev]
      next[next.length - 1] = { ...next[next.length - 1], content }
      return next
    })
  }

  function appendLastAssistant(text: string) {
    setMessages((prev) => {
      const next = [...prev]
      next[next.length - 1] = { ...next[next.length - 1], content: next[next.length - 1].content + text }
      return next
    })
  }

  async function send() {
    const text = input.trim()
    if (!text || !apiKey || loading) return

    setInput('')
    setInternalAgentStep(null)
    setInternalAgentDecision(null)
    setAgentError(null)

    if (agentConfig.enabled) {
      await sendAgentTask(text)
    } else {
      await sendChat(text)
    }
  }

  async function sendChat(text: string) {
    const userMsg: Message = { role: 'user', content: text, time: nowHHMM() }
    const history = [...messages, userMsg]
    setMessages([...history, { role: 'assistant', content: '', time: nowHHMM() }])
    setLoading(true)
    const abort = new AbortController()
    abortRef.current = abort
    try {
      await aiClient.streamText({
        config: { baseUrl, apiKey, model },
        signal: abort.signal,
        messages: history.map(({ role, content }) => ({ role, content })),
        onDelta: appendLastAssistant,
      })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') updateLastAssistant(`错误：${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  function getAgentRunner(task: string): AgentRunner | null {
    if (!agentDeviceTarget) return null
    if (!agentThreadRef.current || agentThreadRef.current.task !== task) {
      agentThreadRef.current = createAgentThread(task)
    }

    return new AgentRunner({
      thread: agentThreadRef.current,
      provider: agentProvider ?? aiClient,
      config: { baseUrl, apiKey, model, visionEnabled: agentConfig.visionEnabled },
      adapter: new DeviceAgentAdapter(agentDeviceTarget),
    })
  }

  async function sendAgentTask(text: string) {
    appendMessage('user', text)
    if (!agentConfig.visionEnabled) {
      appendMessage('assistant', 'Agent 控制需要先在左栏设置中确认当前模型支持图像输入。')
      return
    }
    if (!agentDeviceTarget || scrcpyState !== 'streaming') {
      appendMessage('assistant', agentTargetUnavailableReason ?? '连接并开始投屏后可用。')
      return
    }

    const runner = getAgentRunner(text)
    if (!runner) return
    const abort = new AbortController()
    agentAbortRef.current = abort
    setLoading(true)
    try {
      await runAgentLoop(runner, text, abort.signal)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setAgentError(message)
      appendMessage('assistant', `Agent 错误：${message}`)
    } finally {
      setLoading(false)
      agentAbortRef.current = null
    }
  }

  async function runAgentLoop(runner: AgentRunner, latestUserMessage: string, signal: AbortSignal) {
    let executedSteps = 0

    while (!signal.aborted && executedSteps < AGENT_MAX_AUTO_STEPS) {
      const proposal = await runner.proposeNextStep(latestUserMessage, { includeScreenTree: agentConfig.includeScreenTree, signal })
      appendMessage('assistant', `Agent 回复：\n${proposal.modelOutput}`)
      setInternalAgentStep(proposal.step)
      setInternalAgentDecision(proposal.decision)

      if (proposal.step.action.type === 'done') {
        setInternalAgentStep(null)
        setInternalAgentDecision(null)
        return
      }

      if (proposal.step.action.type === 'take_over' || proposal.decision.kind === 'block' || proposal.decision.kind === 'take_over') return

      const shouldAutoExecute = agentConfig.autoExecute && (
        proposal.decision.kind === 'allow' || canAutoConfirm(proposal.decision, agentConfig.autoConfirmSafeActions)
      )
      if (!shouldAutoExecute) return

      const result = await runner.executePendingStep({
        actionId: proposal.step.id,
        decision: proposal.decision.kind === 'confirm' ? 'confirm' : 'allow',
        confirmedByUser: proposal.decision.kind === 'confirm',
        issuedAt: Date.now(),
      })
      appendMessage('assistant', `执行结果：${result}`)
      setInternalAgentStep(null)
      setInternalAgentDecision(null)
      executedSteps += 1
    }

    if (executedSteps >= AGENT_MAX_AUTO_STEPS) {
      appendMessage('assistant', `已达到自动执行上限 ${AGENT_MAX_AUTO_STEPS} 步，请检查当前设备状态后继续。`)
    }
  }

  async function executeAgentStep(confirmedByUser: boolean) {
    const step = internalAgentStep
    const decision = internalAgentDecision
    if (!step || !decision || (decision.kind !== 'allow' && decision.kind !== 'confirm')) return
    const task = agentThreadRef.current?.task ?? '观察当前页面'
    const runner = getAgentRunner(task)
    if (!runner) return
    const abort = new AbortController()
    agentAbortRef.current = abort
    setLoading(true)
    setAgentError(null)
    try {
      const result = await runner.executePendingStep({
        actionId: step.id,
        decision: decision.kind,
        confirmedByUser,
        issuedAt: Date.now(),
      })
      appendMessage('assistant', `执行结果：${result}`)
      setInternalAgentStep(null)
      setInternalAgentDecision(null)
      await runAgentLoop(runner, task, abort.signal)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setAgentError(message)
      appendMessage('assistant', `执行失败：${message}`)
    } finally {
      setLoading(false)
      agentAbortRef.current = null
    }
  }

  function stop() {
    abortRef.current?.abort()
    agentAbortRef.current?.abort()
    setLoading(false)
    onStopAgent?.()
  }

  const canUseAgent = agentConfig.enabled
  const effectivePendingStep = pendingAgentStep !== undefined ? pendingAgentStep : internalAgentStep
  const effectivePendingDecision = pendingAgentDecision !== undefined ? pendingAgentDecision : internalAgentDecision
  const effectiveLoading = loading || agentBusy
  const executeAgent = onExecuteAgentStep ?? (() => { void executeAgentStep(false) })
  const confirmAgent = onConfirmAgentStep ?? (() => { void executeAgentStep(true) })

  if (showSettings) {
    return (
      <div className="ai-settings">
        <h3>AI 对话设置</h3>
        <label>Base URL
          <input className="ai-key-input" value={baseUrl} onChange={e => setBaseUrl(e.target.value)} placeholder="https://api.anthropic.com/v1" />
        </label>
        <label>API Key
          <input className="ai-key-input" type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..." />
        </label>
        <div className="ai-model-row">
          <button type="button" onClick={fetchModels} disabled={!apiKey}>获取模型列表</button>
          {models.length > 0
            ? <select value={model} onChange={e => { setModel(e.target.value); localStorage.setItem('ai-model', e.target.value) }}>
                {models.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            : <input className="ai-key-input" value={model} onChange={e => setModel(e.target.value)} placeholder="模型名称" />}
        </div>
        {modelsError && <p className="wifi-error">{modelsError}</p>}
        <button type="button" onClick={saveSettings} disabled={!apiKey}>保存</button>
      </div>
    )
  }

  return (
    <div className="ai-chat">
      <div className="ai-chat-header">
        <h3 className="ai-chat-title">AI 对话</h3>
        <button
          type="button"
          className="ai-chat-clear-btn"
          onClick={clearConversation}
          disabled={messages.length === 0 && !input.trim() && !loading}
          title="清空对话"
          aria-label="清空对话"
        >
          <Trash2 size={14} aria-hidden="true" />
          <span>清空</span>
        </button>
      </div>
      {canUseAgent && <p className="ai-agent-gate">Agent 已启用：当前输入会观察投屏并生成设备动作。</p>}
      <div className="ai-messages" ref={messagesRef}>
        {messages.length === 0 && (
          <div className="ai-empty-state">
            <span className="ai-empty-mark" aria-hidden="true">
              <Bot size={18} />
            </span>
            <h4>{canUseAgent ? '开始新的设备任务' : '开始新的对话'}</h4>
            <p>{canUseAgent ? '描述你要在当前投屏里完成的操作，Agent 会先观察画面再给出动作。' : '输入问题、报错或想法，使用 Ctrl+Enter 快速发送。'}</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`ai-bubble-row ai-bubble-row--${m.role}`}>
            <div className="ai-message-heading">
              <span className={`ai-avatar${m.role === 'user' ? ' ai-avatar--user' : ''}`}>
                {m.role === 'assistant' ? <Bot size={16} aria-hidden="true" /> : <User size={14} aria-hidden="true" />}
              </span>
              <span>{m.role === 'assistant' ? 'AI 助手' : '你'}</span>
            </div>
            <div className="ai-bubble-wrap">
              <div className={`ai-bubble ai-bubble--${m.role}`}>{m.content || (m.role === 'assistant' && loading ? '…' : '')}</div>
              <div className="ai-bubble-meta">{m.time}{m.role === 'user' && <span className="ai-sent-mark">✓</span>}</div>
            </div>
          </div>
        ))}
        {agentError && <p className="agent-error" role="alert">{agentError}</p>}
        {effectivePendingStep && effectivePendingDecision && agentDeviceTarget && (
          <div className="ai-agent-inline">
            <AgentStepCard step={effectivePendingStep} decision={effectivePendingDecision} onExecute={executeAgent} />
            <SensitiveActionDialog step={effectivePendingStep} decision={effectivePendingDecision} target={agentDeviceTarget} onConfirm={confirmAgent} />
          </div>
        )}
      </div>
      <div className="ai-composer">
        <textarea
          className="ai-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); void send() } }}
          placeholder={canUseAgent ? '输入 Agent 任务，按 Ctrl+Enter 发送' : '输入问题，按 Ctrl+Enter 发送'}
          rows={2}
          disabled={effectiveLoading}
        />
        <div className="ai-composer-footer">
          <div className="ai-actions">
            {effectiveLoading
              ? <button type="button" className="ai-send-btn" onClick={stop} title="停止" aria-label="停止"><Square size={12} fill="currentColor" aria-hidden="true" /></button>
              : <button type="button" className="ai-send-btn" onClick={send} disabled={!input.trim()} title="发送" aria-label="发送"><Send size={14} aria-hidden="true" /></button>}
            <button type="button" className="ai-settings-btn" onClick={() => setShowSettings(true)} title="设置" aria-label="AI 设置">
              <Settings size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function canAutoConfirm(decision: SafetyDecision, enabled: boolean): boolean {
  return enabled && decision.kind === 'confirm' && decision.matchedSignals.length === 0
}
