export type AiProviderKind = 'anthropic' | 'openai-compatible' | 'openai-responses'

export interface AiProviderConfig {
  baseUrl: string
  apiKey: string
  model: string
  maxTokens?: number
  visionEnabled?: boolean
}

export type AiMessageContentPart =
  | { type: 'text'; text: string }
  | { type: 'image'; dataUrl: string; mediaType?: string }

export interface AiMessage {
  role: 'user' | 'assistant'
  content: string | AiMessageContentPart[]
}

export interface StreamTextRequest {
  config: AiProviderConfig
  messages: AiMessage[]
  signal?: AbortSignal
  onDelta: (text: string) => void
}
