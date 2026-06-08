type ProxyRequest = {
  url?: string
  method?: string
  headers: Record<string, string | string[] | undefined>
  [Symbol.asyncIterator]?: () => AsyncIterator<Uint8Array>
}

type ProxyResponse = {
  statusCode: number
  setHeader(name: string, value: string): void
  write(chunk: Uint8Array | string): void
  end(chunk?: Uint8Array | string): void
}

export function createAiProviderProxyMiddleware() {
  return async (request: ProxyRequest, response: ProxyResponse) => {
    const target = readProxyTarget(request.url)
    if (!target) {
      response.statusCode = 400
      response.setHeader('content-type', 'application/json; charset=utf-8')
      response.end(JSON.stringify({ error: '缺少 url 参数' }))
      return
    }

    try {
      const upstream = await fetch(target, {
        method: request.method,
        headers: forwardHeaders(request.headers),
        body: canHaveBody(request.method) ? await readRequestBody(request) : undefined,
      })

      response.statusCode = upstream.status
      upstream.headers.forEach((value, key) => {
        if (key.toLowerCase() === 'access-control-allow-origin') return
        response.setHeader(key, value)
      })

      if (!upstream.body) {
        response.end()
        return
      }

      const reader = upstream.body.getReader()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        response.write(value)
      }
      response.end()
    } catch (error) {
      response.statusCode = 502
      response.setHeader('content-type', 'application/json; charset=utf-8')
      response.end(JSON.stringify({
        error: error instanceof Error ? error.message : String(error),
      }))
    }
  }
}

async function readRequestBody(request: ProxyRequest): Promise<Blob | undefined> {
  const iteratorFactory = request[Symbol.asyncIterator]
  if (!iteratorFactory) return undefined

  const chunks: Uint8Array[] = []
  const iterator = iteratorFactory.call(request)
  while (true) {
    const { done, value } = await iterator.next()
    if (done) break
    if (value) chunks.push(value)
  }

  if (chunks.length === 0) return undefined
  if (chunks.length === 1) return new Blob([toBlobPart(chunks[0])])

  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0)
  const merged = new Uint8Array(totalLength)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new Blob([toBlobPart(merged)])
}

function toBlobPart(chunk: Uint8Array): ArrayBuffer {
  return chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer
}

function readProxyTarget(url: string | undefined): string | null {
  if (!url) return null
  const parsed = new URL(url, 'http://localhost')
  const target = parsed.searchParams.get('url')
  if (!target) return null
  if (!/^https?:\/\//i.test(target)) return null
  return target
}

function forwardHeaders(headers: Record<string, string | string[] | undefined>) {
  const next = new Headers()

  for (const [key, value] of Object.entries(headers)) {
    if (!value) continue
    const lower = key.toLowerCase()
    if (lower === 'host' || lower === 'origin' || lower === 'content-length') continue
    next.set(key, Array.isArray(value) ? value.join(', ') : value)
  }

  return next
}

function canHaveBody(method: string | undefined) {
  return method !== 'GET' && method !== 'HEAD'
}
