import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { ControlBridge } from './control-bridge'
import type { ScrcpyControllerInterface } from './types'

function createMockController(): ScrcpyControllerInterface {
  return {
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
}

function createCanvas(width = 200, height = 400): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  // jsdom 不支持 getBoundingClientRect 真实值，手动 mock
  canvas.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => {},
  })
  return canvas
}

describe('ControlBridge', () => {
  let controller: ScrcpyControllerInterface
  let canvas: HTMLCanvasElement
  let bridge: ControlBridge

  beforeEach(() => {
    controller = createMockController()
    canvas = createCanvas(200, 400)
    bridge = new ControlBridge(controller, 1080, 1920)
  })

  afterEach(() => {
    bridge.detach()
  })

  describe('attach/detach', () => {
    it('attach 后 isAttached 为 true', () => {
      bridge.attach(canvas)
      expect(bridge.isAttached()).toBe(true)
    })

    it('detach 后 isAttached 为 false', () => {
      bridge.attach(canvas)
      bridge.detach()
      expect(bridge.isAttached()).toBe(false)
    })

    it('未 attach 时 isAttached 为 false', () => {
      expect(bridge.isAttached()).toBe(false)
    })
  })

  describe('触控事件', () => {
    it('mousedown 触发 injectTouch down', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: 100, clientY: 200, bubbles: true }))
      expect(controller.injectTouch).toHaveBeenCalledWith('down', 540, 960, 1080, 1920)
    })

    it('mousemove（按下时）触发 injectTouch move', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: 100, clientY: 200, buttons: 1, bubbles: true }))
      canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: 150, clientY: 300, buttons: 1, bubbles: true }))
      expect(controller.injectTouch).toHaveBeenCalledWith('move', 810, 1440, 1080, 1920)
    })

    it('mousemove（未按下）不触发 injectTouch', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 200, buttons: 0, bubbles: true }))
      expect(controller.injectTouch).not.toHaveBeenCalled()
    })

    it('mouseup 触发 injectTouch up', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: 100, clientY: 200, bubbles: true }))
      canvas.dispatchEvent(new MouseEvent('mouseup', { clientX: 100, clientY: 200, bubbles: true }))
      expect(controller.injectTouch).toHaveBeenLastCalledWith('up', 540, 960, 1080, 1920)
    })
  })

  describe('滚轮事件', () => {
    it('wheel 触发 injectScroll', () => {
      bridge.attach(canvas)
      const wheelEvent = new WheelEvent('wheel', { clientX: 100, clientY: 200, deltaX: 0, deltaY: -120, bubbles: true })
      canvas.dispatchEvent(wheelEvent)
      expect(controller.injectScroll).toHaveBeenCalledWith(540, 960, 0, 1, 1080, 1920)
    })

    it('向下滚动 deltaY 为正，dy 为负', () => {
      bridge.attach(canvas)
      const wheelEvent = new WheelEvent('wheel', { clientX: 100, clientY: 200, deltaX: 0, deltaY: 120, bubbles: true })
      canvas.dispatchEvent(wheelEvent)
      expect(controller.injectScroll).toHaveBeenCalledWith(540, 960, 0, -1, 1080, 1920)
    })
  })

  describe('键盘事件', () => {
    it('keydown 功能键触发 injectKeycode down', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', bubbles: true }))
      expect(controller.injectKeycode).toHaveBeenCalledWith('down', 66, 0)
    })

    it('keyup 功能键触发 injectKeycode up', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', bubbles: true }))
      expect(controller.injectKeycode).toHaveBeenCalledWith('up', 66, 0)
    })

    it('未知按键不触发 injectKeycode', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new KeyboardEvent('keydown', { code: 'UnknownKey', bubbles: true }))
      expect(controller.injectKeycode).not.toHaveBeenCalled()
    })

    it('可打印字符 keydown 走 injectText 而非 keycode', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', bubbles: true }))
      expect(controller.injectText).toHaveBeenCalledWith('a')
      expect(controller.injectKeycode).not.toHaveBeenCalled()
    })

    it('可打印字符 keyup 不重复注入', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new KeyboardEvent('keyup', { key: 'a', code: 'KeyA', bubbles: true }))
      expect(controller.injectText).not.toHaveBeenCalled()
      expect(controller.injectKeycode).not.toHaveBeenCalled()
    })

    it('Ctrl 组合键走 keycode 并带 metaState', () => {
      bridge.attach(canvas)
      // AndroidKeyEventMeta.Ctrl = 4096
      canvas.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: true, bubbles: true }),
      )
      expect(controller.injectKeycode).toHaveBeenCalledWith('down', 29, 4096)
      expect(controller.injectText).not.toHaveBeenCalled()
    })
  })

  describe('剪贴板快捷键', () => {
    it('Ctrl+C 触发 onCopy 并 preventDefault，不下发 keycode', () => {
      const onCopy = vi.fn()
      const onPaste = vi.fn()
      bridge.setClipboardShortcuts(onCopy, onPaste)
      bridge.attach(canvas)
      const event = new KeyboardEvent('keydown', { key: 'c', code: 'KeyC', ctrlKey: true, bubbles: true, cancelable: true })
      canvas.dispatchEvent(event)
      expect(onCopy).toHaveBeenCalledOnce()
      expect(event.defaultPrevented).toBe(true)
      expect(controller.injectKeycode).not.toHaveBeenCalled()
    })

    it('Ctrl+Shift+V 触发 onPaste 并 preventDefault', () => {
      const onCopy = vi.fn()
      const onPaste = vi.fn()
      bridge.setClipboardShortcuts(onCopy, onPaste)
      bridge.attach(canvas)
      const event = new KeyboardEvent('keydown', { key: 'v', code: 'KeyV', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })
      canvas.dispatchEvent(event)
      expect(onPaste).toHaveBeenCalledOnce()
      expect(event.defaultPrevented).toBe(true)
    })
  })

  describe('鼠标按键区分', () => {
    it('右键 contextmenu 触发 Back keycode 并 preventDefault', () => {
      bridge.attach(canvas)
      const event = new MouseEvent('contextmenu', { clientX: 100, clientY: 200, bubbles: true, cancelable: true })
      canvas.dispatchEvent(event)
      // Back = 4，down + up
      expect(controller.injectKeycode).toHaveBeenCalledWith('down', 4, 0)
      expect(controller.injectKeycode).toHaveBeenCalledWith('up', 4, 0)
      expect(event.defaultPrevented).toBe(true)
    })

    it('中键 mousedown 触发 Home keycode', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new MouseEvent('mousedown', { button: 1, clientX: 100, clientY: 200, bubbles: true }))
      // Home = 3，down + up
      expect(controller.injectKeycode).toHaveBeenCalledWith('down', 3, 0)
      expect(controller.injectKeycode).toHaveBeenCalledWith('up', 3, 0)
      expect(controller.injectTouch).not.toHaveBeenCalled()
    })

    it('右键 mousedown 不触发 injectTouch', () => {
      bridge.attach(canvas)
      canvas.dispatchEvent(new MouseEvent('mousedown', { button: 2, clientX: 100, clientY: 200, bubbles: true }))
      expect(controller.injectTouch).not.toHaveBeenCalled()
    })
  })

  describe('detach 后事件不再触发', () => {
    it('detach 后 mousedown 不触发', () => {
      bridge.attach(canvas)
      bridge.detach()
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: 100, clientY: 200, bubbles: true }))
      expect(controller.injectTouch).not.toHaveBeenCalled()
    })

    it('detach 后 keydown 不触发', () => {
      bridge.attach(canvas)
      bridge.detach()
      canvas.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', bubbles: true }))
      expect(controller.injectKeycode).not.toHaveBeenCalled()
    })
  })
})
