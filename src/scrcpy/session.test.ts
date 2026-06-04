import { describe, expect, it, vi } from 'vitest'
import { ScrcpySession } from './session'
import type { ScrcpyVideoPacket } from './types'

function createMockDeps() {
  const mockController = {
    injectTouch: vi.fn(),
    injectKeycode: vi.fn(),
    injectScroll: vi.fn(),
    injectText: vi.fn(),
  }

  const packets: ScrcpyVideoPacket[] = [
    { type: 'configuration', data: new Uint8Array([0, 0, 0, 1]) },
    { type: 'data', keyframe: true, data: new Uint8Array([1, 2, 3]) },
  ]

  const mockClose = vi.fn(async () => {})
  const mockFetchBinary = vi.fn(async () => new ReadableStream<Uint8Array>())
  const mockStartScrcpy = vi.fn(async () => ({
    videoStream: (async function* () {
      for (const p of packets) yield p
    })(),
    controller: mockController,
    close: mockClose,
  }))

  return { mockController, mockFetchBinary, mockStartScrcpy, mockClose }
}

describe('ScrcpySession', () => {
  it('初始状态为 idle', () => {
    const { mockFetchBinary, mockStartScrcpy } = createMockDeps()
    const session = new ScrcpySession({} as any, mockFetchBinary, mockStartScrcpy)
    expect(session.state).toBe('idle')
  })

  it('start 后状态为 streaming', async () => {
    const { mockFetchBinary, mockStartScrcpy } = createMockDeps()
    const session = new ScrcpySession({} as any, mockFetchBinary, mockStartScrcpy)
    const canvas = document.createElement('canvas')
    await session.start(canvas)
    expect(session.state).toBe('streaming')
  })

  it('start 将视频流 feed 到 renderer', async () => {
    const { mockFetchBinary, mockStartScrcpy } = createMockDeps()
    const session = new ScrcpySession({} as any, mockFetchBinary, mockStartScrcpy)
    const canvas = document.createElement('canvas')
    await session.start(canvas)
    // 等待 video consumer 处理完
    await new Promise((r) => setTimeout(r, 10))
    // renderer 的 hasConfiguration 应该为 true（因为收到了 config packet）
    expect(session.hasConfiguration()).toBe(true)
  })

  it('start 绑定 control bridge', async () => {
    const { mockFetchBinary, mockStartScrcpy } = createMockDeps()
    const session = new ScrcpySession({} as any, mockFetchBinary, mockStartScrcpy)
    const canvas = document.createElement('canvas')
    canvas.getBoundingClientRect = () => ({
      left: 0, top: 0, width: 200, height: 400, right: 200, bottom: 400, x: 0, y: 0, toJSON: () => {},
    })
    await session.start(canvas)
    // 等 video consumer 处理获取 resolution
    await new Promise((r) => setTimeout(r, 10))
    expect(session.isControlBridgeAttached()).toBe(true)
  })

  it('stop 后状态为 stopped', async () => {
    const { mockFetchBinary, mockStartScrcpy, mockClose } = createMockDeps()
    const session = new ScrcpySession({} as any, mockFetchBinary, mockStartScrcpy)
    const canvas = document.createElement('canvas')
    await session.start(canvas)
    await session.stop()
    expect(session.state).toBe('stopped')
    expect(mockClose).toHaveBeenCalled()
  })

  it('onStateChange 回调正确触发', async () => {
    const { mockFetchBinary, mockStartScrcpy } = createMockDeps()
    const session = new ScrcpySession({} as any, mockFetchBinary, mockStartScrcpy)
    const states: string[] = []
    session.onStateChange((s) => states.push(s))
    const canvas = document.createElement('canvas')
    await session.start(canvas)
    expect(states).toContain('pushing')
    expect(states).toContain('starting')
    expect(states).toContain('streaming')
  })

  it('start 失败后状态为 error', async () => {
    const mockFetchBinary = vi.fn(async () => { throw new Error('网络错误') })
    const session = new ScrcpySession({} as any, mockFetchBinary)
    const canvas = document.createElement('canvas')
    await session.start(canvas).catch(() => {})
    expect(session.state).toBe('error')
  })
})
