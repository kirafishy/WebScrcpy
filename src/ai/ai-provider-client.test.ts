import { describe, expect, it, vi } from 'vitest'
import { AiProviderClient } from './ai-provider-client'

function streamResponse(lines: string[]) {
  const encoder = new TextEncoder()
  return new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(lines.join('\n')))
        controller.close()
      },
    }),
    { status: 200 },
  )
}

describe('AiProviderClient', () => {
  it('默认 fetcher 保持 window.fetch 的调用 receiver', async () => {
    const originalWindowFetch = window.fetch
    const windowLike = window as typeof window & { fetch: typeof fetch }
    const fetchSpy = vi.fn(function (this: Window, _input: RequestInfo | URL, _init?: RequestInit) {
      if (this !== window) throw new TypeError('Illegal invocation')
      return Promise.resolve(new Response(JSON.stringify({ data: [{ id: 'model-a' }] })))
    })
    windowLike.fetch = fetchSpy as typeof fetch

    try {
      const client = new AiProviderClient()

      await expect(client.fetchModels({
        baseUrl: 'https://example.com/v1',
        apiKey: 'test-key',
        model: '',
      })).resolves.toEqual(['model-a'])
    } finally {
      windowLike.fetch = originalWindowFetch
    }
  })

  it('使用 Anthropic headers、messages endpoint 和 stream body', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => streamResponse([
      'data: {"type":"content_block_delta","delta":{"text":"你好"}}',
      'data: [DONE]',
    ]))
    const onDelta = vi.fn()
    const client = new AiProviderClient(fetcher)

    await client.streamText({
      config: {
        baseUrl: 'https://api.anthropic.com/v1',
        apiKey: 'test-key',
        model: 'claude-test',
      },
      messages: [{ role: 'user', content: 'hi' }],
      onDelta,
    })

    expect(fetcher).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'content-type': 'application/json',
          'x-api-key': 'test-key',
          'anthropic-version': '2023-06-01',
        }),
      }),
    )
    const [, requestInit] = fetcher.mock.calls[0]
    expect(JSON.parse(String(requestInit?.body))).toMatchObject({
      model: 'claude-test',
      max_tokens: 2048,
      stream: true,
      messages: [{ role: 'user', content: 'hi' }],
    })
    expect(onDelta).toHaveBeenCalledWith('你好')
  })

  it('Anthropic 请求把图片消息转换为 image source content block', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => streamResponse([
      'data: {"type":"content_block_delta","delta":{"text":"ok"}}',
    ]))
    const client = new AiProviderClient(fetcher)

    await client.streamText({
      config: { baseUrl: 'https://api.anthropic.com/v1', apiKey: 'test-key', model: 'claude-test' },
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: '观察屏幕' },
          { type: 'image', dataUrl: 'data:image/png;base64,abc123', mediaType: 'image/png' },
        ],
      }],
      onDelta: vi.fn(),
    })

    const [, requestInit] = fetcher.mock.calls[0]
    expect(JSON.parse(String(requestInit?.body)).messages[0].content).toEqual([
      { type: 'text', text: '观察屏幕' },
      { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'abc123' } },
    ])
  })

  it('使用 OpenAI-compatible authorization header 和 chat completions endpoint', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => streamResponse([
      'data: {"choices":[{"delta":{"content":"hello"}}]}',
      'data: [DONE]',
    ]))
    const onDelta = vi.fn()
    const client = new AiProviderClient(fetcher)

    await client.streamText({
      config: {
        baseUrl: 'https://example.com/v1/',
        apiKey: 'test-key',
        model: 'model-a',
      },
      messages: [{ role: 'user', content: 'hi' }],
      onDelta,
    })

    expect(fetcher).toHaveBeenCalledWith(
      'https://example.com/v1/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({
          'content-type': 'application/json',
          authorization: 'Bearer test-key',
        }),
      }),
    )
    expect(onDelta).toHaveBeenCalledWith('hello')
  })

  it('OpenAI-compatible 请求把图片消息转换为 image_url content block', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => streamResponse([
      'data: {"choices":[{"delta":{"content":"ok"}}]}',
    ]))
    const client = new AiProviderClient(fetcher)

    await client.streamText({
      config: { baseUrl: 'https://example.com/v1', apiKey: 'test-key', model: 'vision-model' },
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: '观察屏幕' },
          { type: 'image', dataUrl: 'data:image/png;base64,abc123', mediaType: 'image/png' },
        ],
      }],
      onDelta: vi.fn(),
    })

    const [, requestInit] = fetcher.mock.calls[0]
    expect(JSON.parse(String(requestInit?.body)).messages[0].content).toEqual([
      { type: 'text', text: '观察屏幕' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,abc123' } },
    ])
  })

  it('获取模型列表并过滤无效 id', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      data: [{ id: 'model-a' }, { id: '' }, { id: 'model-b' }],
    })))
    const client = new AiProviderClient(fetcher)

    await expect(client.fetchModels({
      baseUrl: 'https://example.com/v1',
      apiKey: 'test-key',
      model: '',
    })).resolves.toEqual(['model-a', 'model-b'])
  })
})
