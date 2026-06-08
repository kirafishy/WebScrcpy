import type { AiMessage, AiMessageContentPart, AiProviderConfig, AiProviderKind, StreamTextRequest } from './ai-provider-types'
import { extractTextDeltaFromSseLine } from './stream-parser'

type Fetcher = typeof fetch
type RequestTarget = { url: string; headers: Record<string, string> }

export class AiProviderClient {
  constructor(private readonly fetcher: Fetcher = defaultFetcher) {}

  async fetchModels(config: AiProviderConfig): Promise<string[]> {
    const target = buildRequestTarget(`${normalizeBaseUrl(config.baseUrl)}/models`, config)
    const response = await this.fetcher(target.url, {
      headers: target.headers,
    })
    if (!response.ok) throw new Error(`${response.status}`)

    const data = await response.json() as { data?: Array<{ id?: unknown }> }
    return (data.data ?? [])
      .map((model) => model.id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0)
  }

  async streamText({ config, messages, signal, onDelta }: StreamTextRequest): Promise<void> {
    const provider = getProviderKind(config)
    const target = buildRequestTarget(buildStreamUrl(config.baseUrl, provider), config)
    const response = await this.fetcher(target.url, {
      method: 'POST',
      headers: target.headers,
      signal,
      body: JSON.stringify(buildStreamBody(config, messages, provider)),
    })

    if (!response.ok) throw new Error(`API 错误 ${response.status}: ${await response.text()}`)
    if (!response.body) throw new Error('API 响应缺少流式内容')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const text = extractTextDeltaFromSseLine(line, provider)
        if (text) onDelta(text)
      }
    }

    const text = extractTextDeltaFromSseLine(buffer, provider)
    if (text) onDelta(text)
  }
}

const defaultFetcher: Fetcher = (input, init) => globalThis.fetch.call(globalThis, input, init)

export function getProviderKind(config: Pick<AiProviderConfig, 'baseUrl' | 'model'>): AiProviderKind {
  if (config.baseUrl.includes('anthropic.com')) return 'anthropic'
  if (config.baseUrl.includes('opencode.ai/zen/')) {
    if (isAnthropicModel(config.model)) return 'anthropic'
    if (isResponsesModel(config.model)) return 'openai-responses'
  }
  return 'openai-compatible'
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/$/, '')
}

function buildStreamUrl(baseUrl: string, provider: AiProviderKind): string {
  if (provider === 'anthropic') return `${normalizeBaseUrl(baseUrl)}/messages`
  if (provider === 'openai-responses') return `${normalizeBaseUrl(baseUrl)}/responses`
  return `${normalizeBaseUrl(baseUrl)}/chat/completions`
}

function buildHeaders(config: AiProviderConfig): Record<string, string> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (getProviderKind(config) === 'anthropic') {
    headers['x-api-key'] = config.apiKey
    headers['anthropic-version'] = '2023-06-01'
  } else {
    headers.authorization = `Bearer ${config.apiKey}`
  }
  return headers
}

function buildStreamBody(config: AiProviderConfig, messages: AiMessage[], provider: AiProviderKind) {
  if (provider === 'openai-responses') {
    return {
      model: config.model || 'gpt-4.1-mini',
      max_output_tokens: config.maxTokens ?? 2048,
      stream: true,
      input: messages.map((message) => ({
        role: message.role,
        content: transformResponsesContent(message.content),
      })),
    }
  }

  return {
    model: config.model || (provider === 'anthropic' ? 'claude-haiku-4-5-20251001' : 'gpt-3.5-turbo'),
    max_tokens: config.maxTokens ?? 2048,
    stream: true,
    messages: messages.map((message) => ({
      ...message,
      content: transformMessageContent(message.content, provider),
    })),
  }
}

function transformMessageContent(content: AiMessage['content'], provider: AiProviderKind) {
  if (typeof content === 'string') return content
  return content.map((part) => transformContentPart(part, provider))
}

function transformResponsesContent(content: AiMessage['content']) {
  if (typeof content === 'string') return [{ type: 'input_text', text: content }]
  return content.map((part) => transformResponsesContentPart(part))
}

function transformContentPart(part: AiMessageContentPart, provider: AiProviderKind) {
  if (part.type === 'text') return part

  if (provider === 'anthropic') {
    const image = parseBase64DataUrl(part.dataUrl, part.mediaType)
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: image.mediaType,
        data: image.data,
      },
    }
  }

  return {
    type: 'image_url',
    image_url: { url: part.dataUrl },
  }
}

function transformResponsesContentPart(part: AiMessageContentPart) {
  if (part.type === 'text') {
    return {
      type: 'input_text',
      text: part.text,
    }
  }

  return {
    type: 'input_image',
    image_url: part.dataUrl,
  }
}

function buildRequestTarget(url: string, config: AiProviderConfig): RequestTarget {
  const headers = buildHeaders(config)
  if (!shouldUseSameOriginProxy(url)) return { url, headers }
  return {
    url: `/api/ai-provider?url=${encodeURIComponent(url)}`,
    headers,
  }
}

function shouldUseSameOriginProxy(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false
  const hostname = globalThis.location?.hostname
  return hostname === 'localhost' || hostname === '127.0.0.1'
}

function isAnthropicModel(model: string): boolean {
  return /\bclaude\b/i.test(model)
}

function isResponsesModel(model: string): boolean {
  return /\b(gpt|o1|o3|o4)\b/i.test(model)
}

function parseBase64DataUrl(dataUrl: string, fallbackMediaType?: string): { mediaType: string; data: string } {
  const match = /^data:([^;,]+);base64,(.+)$/i.exec(dataUrl)
  if (!match) throw new Error('图片消息必须使用 base64 data URL')
  return {
    mediaType: fallbackMediaType ?? match[1],
    data: match[2],
  }
}
