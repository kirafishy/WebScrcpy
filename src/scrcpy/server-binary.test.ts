import { describe, expect, it, vi } from 'vitest'
import { fetchServerBinary } from './server-binary'

describe('fetchServerBinary', () => {
  it('从指定 URL 获取服务器二进制并返回 ReadableStream', async () => {
    const fakeData = new Uint8Array([0x50, 0x4b, 0x03, 0x04])
    const fetcher = vi.fn(async () => new Response(fakeData))

    const stream = await fetchServerBinary(fetcher, '/scrcpy-server.jar')

    expect(fetcher).toHaveBeenCalledWith('/scrcpy-server.jar')
    expect(stream).toBeInstanceOf(ReadableStream)

    const reader = stream.getReader()
    const { value } = await reader.read()
    expect(Array.from(value!)).toEqual(Array.from(fakeData))
  })

  it('fetch 失败时抛出错误', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 404 }))

    await expect(fetchServerBinary(fetcher, '/missing.jar')).rejects.toThrow(
      '无法加载 Scrcpy Server',
    )
  })
})
