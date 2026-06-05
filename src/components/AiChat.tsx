import { useEffect, useRef, useState } from 'react'

interface Message { role: 'user' | 'assistant'; content: string }

function isAnthropicUrl(url: string) {
  return url.includes('anthropic.com')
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
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function fetchModels() {
    if (!apiKey) return
    setModelsError(null)
    try {
      const headers: Record<string, string> = { 'content-type': 'application/json' }
      if (isAnthropicUrl(baseUrl)) {
        headers['x-api-key'] = apiKey
        headers['anthropic-version'] = '2023-06-01'
      } else {
        headers['authorization'] = `Bearer ${apiKey}`
      }
      const res = await fetch(`${baseUrl.replace(/\/$/, '')}/models`, { headers })
      if (!res.ok) throw new Error(`${res.status}`)
      const data = await res.json()
      const list: string[] = (data.data ?? []).map((m: { id: string }) => m.id).filter(Boolean)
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

  async function send() {
    if (!input.trim() || !apiKey || loading) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    const history = [...messages, userMsg]
    setMessages([...history, { role: 'assistant', content: '' }])
    setInput('')
    setLoading(true)
    const abort = new AbortController()
    abortRef.current = abort

    try {
      const isAnthropic = isAnthropicUrl(baseUrl)
      const url = `${baseUrl.replace(/\/$/, '')}/${isAnthropic ? 'messages' : 'chat/completions'}`
      const headers: Record<string, string> = { 'content-type': 'application/json' }
      if (isAnthropic) {
        headers['x-api-key'] = apiKey
        headers['anthropic-version'] = '2023-06-01'
      } else {
        headers['authorization'] = `Bearer ${apiKey}`
      }

      const body = isAnthropic
        ? { model: model || 'claude-haiku-4-5-20251001', max_tokens: 2048, stream: true, messages: history }
        : { model: model || 'gpt-3.5-turbo', max_tokens: 2048, stream: true, messages: history }

      const res = await fetch(url, { method: 'POST', headers, signal: abort.signal, body: JSON.stringify(body) })
      if (!res.ok) throw new Error(`API 错误 ${res.status}: ${await res.text()}`)

      const reader = res.body!.getReader()
      const dec = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)
          if (data === '[DONE]') continue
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
        next[next.length - 1] = { role: 'assistant', content: `错误：${e instanceof Error ? e.message : String(e)}` }
        return next
      })
    } finally {
      setLoading(false)
      abortRef.current = null
    }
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
            : <input className="ai-key-input" value={model} onChange={e => setModel(e.target.value)} placeholder="模型名称（如 claude-haiku-4-5-20251001）" />
          }
        </div>
        {modelsError && <p className="wifi-error">{modelsError}</p>}
        <button type="button" onClick={saveSettings} disabled={!apiKey}>保存</button>
      </div>
    )
  }

  return (
    <div className="ai-chat">
      <div className="ai-messages">
        {messages.length === 0 && <p className="center-placeholder">开始对话…</p>}
        {messages.map((m, i) => (
          <div key={i} className={`ai-message ai-message--${m.role}`}>
            <span className="ai-message-role">{m.role === 'user' ? '你' : 'AI'}</span>
            <pre className="ai-message-content">{m.content || '…'}</pre>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="ai-input-row">
        <textarea className="ai-input" value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }}
          placeholder="发消息… (Enter 发送，Shift+Enter 换行)" rows={2} disabled={loading} />
        <div className="ai-actions">
          {loading
            ? <button type="button" onClick={() => abortRef.current?.abort()}>停止</button>
            : <button type="button" onClick={send} disabled={!input.trim()}>发送</button>}
          <button type="button" className="ai-key-btn" onClick={() => setShowSettings(true)} title="设置">⚙️</button>
        </div>
      </div>
    </div>
  )
}
