import { mapMouseToDevice, mapKeyToAndroid } from './input-mapper'
import type { ScrcpyControllerInterface, TouchAction } from './types'

export class ControlBridge {
  private _controller: ScrcpyControllerInterface
  private _deviceWidth: number
  private _deviceHeight: number
  private _canvas: HTMLCanvasElement | null = null
  private _mouseDown = false

  private _onMouseDown = (e: MouseEvent) => this.handleMouseDown(e)
  private _onMouseMove = (e: MouseEvent) => this.handleMouseMove(e)
  private _onMouseUp = (e: MouseEvent) => this.handleMouseUp(e)
  private _onWheel = (e: WheelEvent) => this.handleWheel(e)
  private _onKeyDown = (e: KeyboardEvent) => this.handleKey(e, 'down')
  private _onKeyUp = (e: KeyboardEvent) => this.handleKey(e, 'up')

  constructor(controller: ScrcpyControllerInterface, deviceWidth: number, deviceHeight: number) {
    this._controller = controller
    this._deviceWidth = deviceWidth
    this._deviceHeight = deviceHeight
  }

  attach(canvas: HTMLCanvasElement): void {
    this._canvas = canvas
    canvas.addEventListener('mousedown', this._onMouseDown)
    canvas.addEventListener('mousemove', this._onMouseMove)
    canvas.addEventListener('mouseup', this._onMouseUp)
    canvas.addEventListener('wheel', this._onWheel)
    canvas.addEventListener('keydown', this._onKeyDown)
    canvas.addEventListener('keyup', this._onKeyUp)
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
    canvas.removeEventListener('wheel', this._onWheel)
    canvas.removeEventListener('keydown', this._onKeyDown)
    canvas.removeEventListener('keyup', this._onKeyUp)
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

  private handleMouseDown(e: MouseEvent): void {
    this._mouseDown = true
    this.injectTouch('down', e)
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this._mouseDown || e.buttons === 0) return
    this.injectTouch('move', e)
  }

  private handleMouseUp(e: MouseEvent): void {
    this._mouseDown = false
    this.injectTouch('up', e)
  }

  private handleWheel(e: WheelEvent): void {
    const rect = this._canvas!.getBoundingClientRect()
    const { x, y } = mapMouseToDevice(e, rect, this._deviceWidth, this._deviceHeight)
    const dx = e.deltaX > 0 ? -1 : e.deltaX < 0 ? 1 : 0
    const dy = e.deltaY > 0 ? -1 : e.deltaY < 0 ? 1 : 0
    this._controller.injectScroll(x, y, dx, dy, this._deviceWidth, this._deviceHeight)
  }

  private handleKey(e: KeyboardEvent, action: 'down' | 'up'): void {
    const keycode = mapKeyToAndroid(e.code)
    if (keycode === null) return
    this._controller.injectKeycode(action, keycode, 0)
  }
}
