import { describe, expect, it, vi } from 'vitest'
import { cleanupAllSessions, registerDisconnectHandler } from './usePageUnload'

describe('registerDisconnectHandler', () => {
  it('设备断连时调用回调', () => {
    const onDisconnect = vi.fn()
    const listeners: Array<(event: { device: unknown }) => void> = []
    const usb = {
      addEventListener: vi.fn((event: string, cb: (event: { device: unknown }) => void) => {
        if (event === 'disconnect') listeners.push(cb)
      }),
      removeEventListener: vi.fn(),
    }

    const cleanup = registerDisconnectHandler(usb as unknown as EventTarget, 'ABC123', onDisconnect)

    listeners[0]({ device: { serialNumber: 'ABC123' } })
    expect(onDisconnect).toHaveBeenCalledOnce()

    cleanup()
    expect(usb.removeEventListener).toHaveBeenCalled()
  })

  it('其他设备断连不触发回调', () => {
    const onDisconnect = vi.fn()
    const listeners: Array<(event: { device: unknown }) => void> = []
    const usb = {
      addEventListener: vi.fn((_event: string, cb: (event: { device: unknown }) => void) => {
        listeners.push(cb)
      }),
      removeEventListener: vi.fn(),
    }

    registerDisconnectHandler(usb as unknown as EventTarget, 'ABC123', onDisconnect)

    listeners[0]({ device: { serialNumber: 'OTHER' } })
    expect(onDisconnect).not.toHaveBeenCalled()
  })
})

describe('cleanupAllSessions', () => {
  it('调用所有 session 的 disconnect', async () => {
    const sessions = [
      { disconnect: vi.fn(async () => {}) },
      { disconnect: vi.fn(async () => {}) },
    ]

    await cleanupAllSessions(sessions as unknown as Array<{ disconnect(): Promise<void> }>)

    expect(sessions[0].disconnect).toHaveBeenCalledOnce()
    expect(sessions[1].disconnect).toHaveBeenCalledOnce()
  })

  it('单个 disconnect 失败不影响其他', async () => {
    const sessions = [
      { disconnect: vi.fn(async () => { throw new Error('fail') }) },
      { disconnect: vi.fn(async () => {}) },
    ]

    await cleanupAllSessions(sessions as unknown as Array<{ disconnect(): Promise<void> }>)

    expect(sessions[1].disconnect).toHaveBeenCalledOnce()
  })
})
