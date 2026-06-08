import { describe, expect, it } from 'vitest'
import { extractTextDeltaFromSseLine } from './stream-parser'

describe('extractTextDeltaFromSseLine', () => {
  it('解析 Anthropic content_block_delta 文本增量', () => {
    const line = 'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"你好"}}'

    expect(extractTextDeltaFromSseLine(line, 'anthropic')).toBe('你好')
  })

  it('解析 OpenAI-compatible delta content 文本增量', () => {
    const line = 'data: {"choices":[{"delta":{"content":"hello"}}]}'

    expect(extractTextDeltaFromSseLine(line, 'openai-compatible')).toBe('hello')
  })

  it('忽略 DONE、非 data 行和非法 JSON', () => {
    expect(extractTextDeltaFromSseLine('data: [DONE]', 'openai-compatible')).toBe('')
    expect(extractTextDeltaFromSseLine(': ping', 'openai-compatible')).toBe('')
    expect(extractTextDeltaFromSseLine('data: {bad', 'anthropic')).toBe('')
  })
})
