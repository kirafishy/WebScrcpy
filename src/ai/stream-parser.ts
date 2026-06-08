import type { AiProviderKind } from './ai-provider-types'

export function extractTextDeltaFromSseLine(line: string, provider: AiProviderKind): string {
  if (!line.startsWith('data: ')) return ''

  const data = line.slice(6)
  if (data === '[DONE]') return ''

  try {
    const event = JSON.parse(data) as unknown
    if (!event || typeof event !== 'object') return ''

    if (provider === 'anthropic') {
      return readAnthropicDelta(event)
    }

    return readOpenAiCompatibleDelta(event)
  } catch {
    return ''
  }
}

function readAnthropicDelta(event: object): string {
  if (!('type' in event) || event.type !== 'content_block_delta') return ''
  const delta = 'delta' in event ? event.delta : null
  if (!delta || typeof delta !== 'object') return ''
  const text = 'text' in delta ? delta.text : null
  return typeof text === 'string' ? text : ''
}

function readOpenAiCompatibleDelta(event: object): string {
  const choices = 'choices' in event ? event.choices : null
  if (!Array.isArray(choices)) return ''
  const first = choices[0]
  if (!first || typeof first !== 'object') return ''
  const delta = 'delta' in first ? first.delta : null
  if (!delta || typeof delta !== 'object') return ''
  const content = 'content' in delta ? delta.content : null
  return typeof content === 'string' ? content : ''
}

