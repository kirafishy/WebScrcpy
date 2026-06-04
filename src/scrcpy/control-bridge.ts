import { mapMouseToDevice, mapKeyToAndroid, computeMetaState } from './input-mapper'
import type { KeyAction, ScrcpyControllerInterface, TouchAction } from './types'

// Android keycode 常量
const KEYCODE_HOME = 3
const KEYCODE_BACK = 4

export class ControlBridge {
  private _controller: ScrcpyControllerInterface
  private _deviceWidth: number
  private _deviceHeight: number
  private _canvas: HTMLCanvasElement | null = null
  private _mouseDown = false
  private _onCopyShortcut: (() => void) | null = null
  private _onPasteShortcut: (() => void) | null = null
  private _onPasteText: ((text: string) => void) | null = null

  private _onMouseDown = (e: MouseEvent) => this.handleMouseDown(e)
  private _onMouseMove = (e: MouseEvent) => this.handleMouseMove(e)
  private _onMouseUp = (e: MouseEvent) => this.handleMouseUp(e)
  private _onContextMenu = (e: MouseEvent) => this.handleContextMenu(e)
  private _onWheel = (e: WheelEvent) => this.handleWheel(e)
  private _onKeyDown = (e: KeyboardEvent) => this.handleKey(e, 'down')
  private _onKeyUp = (e: KeyboardEvent) => this.handleKey(e, 'up')
  private _onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData?.getData('text')
    if (text && this._onPasteText) {
      e.preventDefault()
      this._onPasteText(text)
    }
  }

  constructor(controller: ScrcpyControllerInterface, deviceWidth: number, deviceHeight: number) {
    this._controller = controller
    this._deviceWidth = deviceWidth
    this._deviceHeight = deviceHeight
  }

  // 视频解码出真实分辨率后更新设备尺寸，保证触控坐标换算正确
  setDeviceSize(width: number, height: number): void {
    this._deviceWidth = width
    this._deviceHeight = height
  }

  // 注册剪贴板快捷键回调（Ctrl+C 拉取设备剪贴板 / Ctrl+Shift+V 推送本机剪贴板）
  // onPasteText：原生 paste 事件（普通 Ctrl+V）直接拿到文本推送到设备
  setClipboardShortcuts(onCopy: () => void, onPaste: () => void, onPasteText?: (text: string) => void): void {
    this._onCopyShortcut = onCopy
    this._onPasteShortcut = onPaste
    this._onPasteText = onPasteText ?? null
  }

  attach(canvas: HTMLCanvasElement): void {
    this._canvas = canvas
    canvas.addEventListener('mousedown', this._onMouseDown)
    canvas.addEventListener('mousemove', this._onMouseMove)
    canvas.addEventListener('mouseup', this._onMouseUp)
    canvas.addEventListener('contextmenu', this._onContextMenu)
    canvas.addEventListener('wheel', this._onWheel)
    canvas.addEventListener('keydown', this._onKeyDown)
    canvas.addEventListener('keyup', this._onKeyUp)
    canvas.addEventListener('paste', this._onPaste as EventListener)
    // 让 canvas 可以接收键盘事件
    if (!canvas.hasAttribute('tabindex')) {
      canvas.setAttribute('tabindex', '0')
    }
  }

  detach(): void {
    if (!this._canvas) return
    const canvas = this._canvas
    canvas.removeEventListener('mousedown', this._onMouseDown)
    canvas.removeEventListener('mousemove', this._onMouseMove)
    canvas.removeEventListener('mouseup', this._onMouseUp)
    canvas.removeEventListener('contextmenu', this._onContextMenu)
    canvas.removeEventListener('wheel', this._onWheel)
    canvas.removeEventListener('keydown', this._onKeyDown)
    canvas.removeEventListener('keyup', this._onKeyUp)
    canvas.removeEventListener('paste', this._onPaste as EventListener)
    this._canvas = null
    this._mouseDown = false
  }

  isAttached(): boolean {
    return this._canvas !== null
  }

  private injectTouch(action: TouchAction, e: MouseEvent): void {
    const rect = this._canvas!.getBoundingClientRect()
    const { x, y } = mapMouseToDevice(e, rect, this._deviceWidth, this._deviceHeight)
    this._controller.injectTouch(action, x, y, this._deviceWidth, this._deviceHeight)
  }

  // 注入一次完整的按键（down + up），用于鼠标键映射到 Android 按键
  private tapKeycode(keycode: number): void {
    this._controller.injectKeycode('down', keycode, 0)
    this._controller.injectKeycode('up', keycode, 0)
  }

  private handleMouseDown(e: MouseEvent): void {
    // 0=左键（触控），1=中键（Home），2=右键（交由 contextmenu 处理）
    if (e.button === 0) {
      this._mouseDown = true
      this.injectTouch('down', e)
    } else if (e.button === 1) {
      this.tapKeycode(KEYCODE_HOME)
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this._mouseDown || e.buttons === 0) return
    this.injectTouch('move', e)
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button !== 0) return
    this._mouseDown = false
    this.injectTouch('up', e)
  }

  private handleContextMenu(e: MouseEvent): void {
    // 右键 → 返回键，阻止浏览器右键菜单
    e.preventDefault()
    this.tapKeycode(KEYCODE_BACK)
  }

  private handleWheel(e: WheelEvent): void {
    const rect = this._canvas!.getBoundingClientRect()
    const { x, y } = mapMouseToDevice(e, rect, this._deviceWidth, this._deviceHeight)
    const dx = e.deltaX > 0 ? -1 : e.deltaX < 0 ? 1 : 0
    const dy = e.deltaY > 0 ? -1 : e.deltaY < 0 ? 1 : 0
    this._controller.injectScroll(x, y, dx, dy, this._deviceWidth, this._deviceHeight)
  }

  private handleKey(e: KeyboardEvent, action: KeyAction): void {
    // 剪贴板快捷键拦截（仅 keydown），不再下发给设备
    if (action === 'down' && (e.ctrlKey || e.metaKey)) {
      // Ctrl+Shift+V：推送本机剪贴板到设备
      if (e.shiftKey && (e.code === 'KeyV' || e.key === 'V' || e.key === 'v')) {
        e.preventDefault()
        this._onPasteShortcut?.()
        return
      }
      // Ctrl+C：拉取设备剪贴板到浏览器
      if (!e.shiftKey && (e.code === 'KeyC' || e.key === 'c' || e.key === 'C')) {
        e.preventDefault()
        this._onCopyShortcut?.()
        return
      }
    }

    const metaState = computeMetaState(e)

    // 可打印字符（单字符 key，且无 Ctrl/Meta 修饰）走文本输入，仅在 keydown 注入一次
    const isPrintable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey
    if (isPrintable) {
      if (action === 'down') {
        this._controller.injectText(e.key)
      }
      return
    }

    // 功能键 / 方向键 / 修饰组合走 keycode
    const keycode = mapKeyToAndroid(e.code)
    if (keycode === null) return
    this._controller.injectKeycode(action, keycode, metaState)
  }
}
