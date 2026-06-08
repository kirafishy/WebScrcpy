import { Bot, Send, Settings, Square, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface Message { role: 'user' | 'assistant'; content: string; time?: string }

function isAnthropicUrl(url: string) { return url.includes('anthropic.com') }

function nowHHMM() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function AiChat() {
  const [baseUrl, setBaseUrl] = useState(() => localStorage.getItem('ai-base-url') ?? 'https://api.anthropic.com/v1')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('ai-api-key') ?? '')
  const [model, setModel] = useState(() => localStorage.getItem('ai-model') ?? '')
  const [models, setModels] = useState<string[]>([])
  const [showSettings, setShowSettings] = useState(!localStorage.getItem('ai-api-key'))
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [modelsError, setModelsError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const messagesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesRef.current?.scrollTo({
      top: messagesRef.current.scrollHeight,
      behavior: 'smooth'
    })
  }, [messages])

  async function fetchModels() {
    if (!apiKey) return
    setModelsError(null)
    try {
      const headers: Record<string, string> = { 'content-type': 'application/json' }
      if (isAnthropicUrl(baseUrl)) { headers['x-api-key'] = apiKey; headers['anthropic-version'] = '2023-06-01' }
      else headers['authorization'] = `Bearer ${apiKey}`
      const res = await fetch(`${baseUrl.replace(/\/$/, '')}/models`, { headers })
      if (!res.ok) throw new Error(`${res.status}`)
      const data = await res.json()
      const list: string[] = (data.data ?? []).map((m: { id: string }) => m.id).filter(Boolean)
      setModels(list)
      if (!model && list.length) setModel(list[0])
    } catch (e) { setModelsError(`获取模型列表失败: ${e instanceof Error ? e.message : String(e)}`) }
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
    setLoading(false)
    setMessages([])
    setInput('')
  }

  async function send() {
    if (!input.trim() || !apiKey || loading) return
    const userMsg: Message = { role: 'user', content: input.trim(), time: nowHHMM() }
    const history = [...messages, userMsg]
    setMessages([...history, { role: 'assistant', content: '', time: nowHHMM() }])
    setInput('')
    setLoading(true)
    const abort = new AbortController()
    abortRef.current = abort
    try {
      const isAnthropic = isAnthropicUrl(baseUrl)
      const url = `${baseUrl.replace(/\/$/, '')}/${isAnthropic ? 'messages' : 'chat/completions'}`
      const headers: Record<string, string> = { 'content-type': 'application/json' }
      if (isAnthropic) { headers['x-api-key'] = apiKey; headers['anthropic-version'] = '2023-06-01' }
      else headers['authorization'] = `Bearer ${apiKey}`
      const body = isAnthropic
        ? { model: model || 'claude-haiku-4-5-20251001', max_tokens: 2048, stream: true, messages: history.map(({ role, content }) => ({ role, content })) }
        : { model: model || 'gpt-3.5-turbo', max_tokens: 2048, stream: true, messages: history.map(({ role, content }) => ({ role, content })) }
      const res = await fetch(url, { method: 'POST', headers, signal: abort.signal, body: JSON.stringify(body) })
      if (!res.ok) throw new Error(`API 错误 ${res.status}: ${await res.text()}`)
      const reader = res.body!.getReader()
      const dec = new TextDecoder()
      let buf = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n'); buf = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6); if (data === '[DONE]') continue
          try {
            const evt = JSON.parse(data)
            let text = ''
            if (isAnthropic && evt.type === 'content_block_delta') text = evt.delta?.text ?? ''
            else if (!isAnthropic) text = evt.choices?.[0]?.delta?.content ?? ''
            if (text) setMessages(prev => {
              const next = [...prev]
              next[next.length - 1] = { ...next[next.length - 1], content: next[next.length - 1].content + text }
              return next
            })
          } catch { /* ignore */ }
        }
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setMessages(prev => {
        const next = [...prev]
        next[next.length - 1] = { ...next[next.length - 1], content: `错误：${e instanceof Error ? e.message : String(e)}` }
        return next
      })
    } finally { setLoading(false); abortRef.current = null }
  }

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
      <div className="ai-messages" ref={messagesRef}>
        {messages.length === 0 && (
          <section className="ai-empty-state" aria-label="AI 空对话">
            <span className="ai-empty-mark" aria-hidden="true">
              <Bot size={18} />
            </span>
            <h4>开始一段 AI 对话</h4>
            <p>发送设备问题、日志或操作思路。</p>
          </section>
        )}
        {messages.map((m, i) => (
          <article key={i} className={`ai-bubble-row ai-bubble-row--${m.role}`}>
            {m.role === 'assistant' && (
              <div className="ai-message-heading">
                <span className="ai-avatar"><Bot size={15} aria-hidden="true" /></span>
                <span>AI</span>
              </div>
            )}
            <div className="ai-bubble-wrap">
              <div className={`ai-bubble ai-bubble--${m.role}`}>
                {m.content || (m.role === 'assistant' && loading ? '…' : '')}
              </div>
              <div className="ai-bubble-meta">
                {m.time}
                {m.role === 'user' && <span className="ai-sent-mark">✓</span>}
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="ai-composer">
        <textarea className="ai-input" value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); void send() } }}
          placeholder="输入问题，按 Ctrl+Enter 发送" rows={2} disabled={loading} />
        <div className="ai-composer-footer">
          <span className="ai-composer-hint">Ctrl+Enter</span>
          <div className="ai-actions">
            {loading
              ? <button type="button" className="ai-send-btn" onClick={() => abortRef.current?.abort()} title="停止" aria-label="停止">
                  <Square size={12} fill="currentColor" aria-hidden="true" />
                </button>
              : <button type="button" className="ai-send-btn" onClick={send} disabled={!input.trim()} title="发送" aria-label="发送">
                  <Send size={14} aria-hidden="true" />
                </button>}
            <button type="button" className="ai-settings-btn" onClick={() => setShowSettings(true)} title="设置" aria-label="AI 设置">
              <Settings size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
