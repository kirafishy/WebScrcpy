import type { AiMessage, AiMessageContentPart, AiProviderConfig, AiProviderKind, StreamTextRequest } from './ai-provider-types'
import { extractTextDeltaFromSseLine } from './stream-parser'

type Fetcher = typeof fetch

export class AiProviderClient {
  constructor(private readonly fetcher: Fetcher = defaultFetcher) {}

  async fetchModels(config: AiProviderConfig): Promise<string[]> {
    const response = await this.fetcher(`${normalizeBaseUrl(config.baseUrl)}/models`, {
      headers: buildHeaders(config),
    })
    if (!response.ok) throw new Error(`${response.status}`)

    const data = await response.json() as { data?: Array<{ id?: unknown }> }
    return (data.data ?? [])
      .map((model) => model.id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0)
  }

  async streamText({ config, messages, signal, onDelta }: StreamTextRequest): Promise<void> {
    const provider = getProviderKind(config.baseUrl)
    const response = await this.fetcher(buildStreamUrl(config.baseUrl, provider), {
      method: 'POST',
      headers: buildHeaders(config),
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

export function getProviderKind(baseUrl: string): AiProviderKind {
  return baseUrl.includes('anthropic.com') ? 'anthropic' : 'openai-compatible'
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/$/, '')
}

function buildStreamUrl(baseUrl: string, provider: AiProviderKind): string {
  return `${normalizeBaseUrl(baseUrl)}/${provider === 'anthropic' ? 'messages' : 'chat/completions'}`
}

function buildHeaders(config: AiProviderConfig): Record<string, string> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (getProviderKind(config.baseUrl) === 'anthropic') {
    headers['x-api-key'] = config.apiKey
    headers['anthropic-version'] = '2023-06-01'
  } else {
    headers.authorization = `Bearer ${config.apiKey}`
  }
  return headers
}

function buildStreamBody(config: AiProviderConfig, messages: AiMessage[], provider: AiProviderKind) {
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

function parseBase64DataUrl(dataUrl: string, fallbackMediaType?: string): { mediaType: string; data: string } {
  const match = /^data:([^;,]+);base64,(.+)$/i.exec(dataUrl)
  if (!match) throw new Error('图片消息必须使用 base64 data URL')
  return {
    mediaType: fallbackMediaType ?? match[1],
    data: match[2],
  }
}
