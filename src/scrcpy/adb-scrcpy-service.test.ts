import { describe, expect, it, vi } from 'vitest'
import { AdbScrcpyService } from './adb-scrcpy-service'

describe('AdbScrcpyService', () => {
  it('初始状态为 idle', () => {
    const service = new AdbScrcpyService({} as any, vi.fn())
    expect(service.state).toBe('idle')
  })

  it('start 成功后状态为 streaming', async () => {
    const mockVideoStream = (async function* () {})()
    const mockController = {
      injectTouch: vi.fn(),
      injectKeycode: vi.fn(),
      injectScroll: vi.fn(),
      injectText: vi.fn(),
      setScreenPower: vi.fn(),
      backOrScreenOn: vi.fn(),
      resetVideo: vi.fn(),
      setClipboard: vi.fn(),
      rotateDevice: vi.fn(),
    }
    const mockStartScrcpy = vi.fn(async () => ({
      videoStream: mockVideoStream,
      controller: mockController,
      close: vi.fn(),
    }))
    const mockFetchBinary = vi.fn(async () => new ReadableStream())

    const service = new AdbScrcpyService({} as any, mockFetchBinary, mockStartScrcpy)
    await service.start()

    expect(service.state).toBe('streaming')
    expect(mockFetchBinary).toHaveBeenCalled()
    expect(mockStartScrcpy).toHaveBeenCalled()
  })

  it('start 过程中状态经过 pushing → starting → streaming', async () => {
    const states: string[] = []
    const mockStartScrcpy = vi.fn(async () => ({
      videoStream: (async function* () {})(),
      controller: { injectTouch: vi.fn(), injectKeycode: vi.fn(), injectScroll: vi.fn(), injectText: vi.fn(), setScreenPower: vi.fn(), backOrScreenOn: vi.fn(), resetVideo: vi.fn(), setClipboard: vi.fn(), rotateDevice: vi.fn() },
      close: vi.fn(),
    }))
    const mockFetchBinary = vi.fn(async () => new ReadableStream())

    const service = new AdbScrcpyService({} as any, mockFetchBinary, mockStartScrcpy)
    service.onStateChange((s) => states.push(s))
    await service.start()

    expect(states).toEqual(['pushing', 'starting', 'streaming'])
  })

  it('start 失败后状态为 error', async () => {
    const mockFetchBinary = vi.fn(async () => { throw new Error('网络错误') })

    const service = new AdbScrcpyService({} as any, mockFetchBinary)
    await service.start().catch(() => {})

    expect(service.state).toBe('error')
  })

  it('stop 后状态为 stopped', async () => {
    const mockClose = vi.fn(async () => {})
    const mockStartScrcpy = vi.fn(async () => ({
      videoStream: (async function* () {})(),
      controller: { injectTouch: vi.fn(), injectKeycode: vi.fn(), injectScroll: vi.fn(), injectText: vi.fn(), setScreenPower: vi.fn(), backOrScreenOn: vi.fn(), resetVideo: vi.fn(), setClipboard: vi.fn(), rotateDevice: vi.fn() },
      close: mockClose,
    }))
    const mockFetchBinary = vi.fn(async () => new ReadableStream())

    const service = new AdbScrcpyService({} as any, mockFetchBinary, mockStartScrcpy)
    await service.start()
    await service.stop()

    expect(service.state).toBe('stopped')
    expect(mockClose).toHaveBeenCalled()
  })
})
