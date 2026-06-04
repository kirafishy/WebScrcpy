import { describe, expect, it } from 'vitest'
import { checkWebUsbSupport } from './useWebUsbSupport'

describe('checkWebUsbSupport', () => {
  it('navigator.usb 存在时返回 supported', () => {
    const nav = { usb: {} } as unknown as Navigator
    expect(checkWebUsbSupport(nav, true)).toEqual({ supported: true })
  })

  it('navigator.usb 不存在时返回 unsupported + reason', () => {
    const nav = {} as Navigator
    expect(checkWebUsbSupport(nav, true)).toEqual({
      supported: false,
      reason: '当前浏览器不支持 WebUSB，请使用 Chrome、Edge 或其他 Chromium 浏览器。',
    })
  })

  it('非安全上下文时返回 unsupported', () => {
    const nav = {} as Navigator
    const isSecure = false
    expect(checkWebUsbSupport(nav, isSecure)).toEqual({
      supported: false,
      reason: 'WebUSB 要求安全上下文（localhost 或 HTTPS）。',
    })
  })
})
