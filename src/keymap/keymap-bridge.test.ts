import { describe, expect, it, vi } from 'vitest'
import { KeymapBridge } from './keymap-bridge'
import type { KeymapScheme } from './types'

function createMockSession(width = 1080, height = 1920) {
  const controller = {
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
  const session = {
    getController: vi.fn(() => controller),
    getResolution: vi.fn(() => ({ width, height })),
  }
  return { session, controller }
}

function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  return canvas
}

const tapScheme: KeymapScheme = {
  id: 's',
  name: 't',
  controls: [{ id: 'c1', type: 'tap', key: 'KeyE', x: 0.5, y: 0.5 }],
}

describe('KeymapBridge', () => {
  it('attach 后按键经引擎注入设备坐标（× 分辨率）', () => {
    const { session, controller } = createMockSession(1080, 1920)
    const bridge = new KeymapBridge(tapScheme, session as never)
    const canvas = createCanvas()
    bridge.attach(canvas)
    canvas.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true }))
    // 0.5 × 1080 = 540, 0.5 × 1920 = 960
    expect(controller.injectTouch).toHaveBeenCalledWith('down', 540, 960, 1080, 1920, expect.any(BigInt))
  })

  it('detach 后按键不再注入', () => {
    const { session, controller } = createMockSession()
    const bridge = new KeymapBridge(tapScheme, session as never)
    const canvas = createCanvas()
    bridge.attach(canvas)
    bridge.detach()
    canvas.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true }))
    expect(controller.injectTouch).not.toHaveBeenCalled()
  })

  it('未映射的键透传（不 preventDefault）', () => {
    const { session } = createMockSession()
    const bridge = new KeymapBridge(tapScheme, session as never)
    const canvas = createCanvas()
    bridge.attach(canvas)
    const event = new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true, cancelable: true })
    canvas.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('isAttached 反映状态', () => {
    const { session } = createMockSession()
    const bridge = new KeymapBridge(tapScheme, session as never)
    expect(bridge.isAttached()).toBe(false)
    bridge.attach(createCanvas())
    expect(bridge.isAttached()).toBe(true)
    bridge.detach()
    expect(bridge.isAttached()).toBe(false)
  })
})
