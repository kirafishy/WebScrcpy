import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAiProviderProxyMiddleware } from './ai-provider-proxy'

describe('createAiProviderProxyMiddleware', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('转发 GET 请求并透传 JSON 响应', async () => {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(input).toBe('https://opencode.ai/zen/v1/models')
      expect(init?.method).toBe('GET')
      return new Response(JSON.stringify({ data: [{ id: 'model-a' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })
    }) as typeof fetch

    const middleware = createAiProviderProxyMiddleware()
    const response = createMockResponse()

    await middleware(
      createMockRequest('/api/ai-provider?url=https%3A%2F%2Fopencode.ai%2Fzen%2Fv1%2Fmodels'),
      response,
    )

    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toContain('application/json')
    expect(response.body).toBe('{"data":[{"id":"model-a"}]}')
  })

  it('转发 SSE 响应并保留流内容', async () => {
    const encoder = new TextEncoder()
    globalThis.fetch = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"hi"}}]}\n\n'))
          controller.close()
        },
      }),
      {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      },
    )) as typeof fetch

    const middleware = createAiProviderProxyMiddleware()
    const response = createMockResponse()

    await middleware(
      createMockRequest('/api/ai-provider?url=https%3A%2F%2Fexample.com%2Fv1%2Fchat%2Fcompletions', 'POST', '{"a":1}'),
      response,
    )

    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toBe('text/event-stream')
    expect(response.body).toContain('data: {"choices":[{"delta":{"content":"hi"}}]}')
  })
})

function createMockRequest(url: string, method = 'GET', body = '') {
  const chunks = body ? [new TextEncoder().encode(body)] : []

  return {
    url,
    method,
    headers: {
      authorization: 'Bearer test-key',
      'content-type': 'application/json',
    },
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) yield chunk
    },
  }
}

function createMockResponse() {
  const decoder = new TextDecoder()
  return {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: '',
    setHeader(name: string, value: string) {
      this.headers[name.toLowerCase()] = value
    },
    write(chunk: Uint8Array | string) {
      this.body += typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true })
    },
    end(chunk?: Uint8Array | string) {
      if (chunk) this.write(chunk)
    },
  }
}
