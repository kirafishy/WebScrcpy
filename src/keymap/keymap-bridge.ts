import { KeymapEngine } from './keymap-engine'
import type { KeymapScheme, TouchSink } from './types'
import type { ScrcpySession } from '../scrcpy/session'

/**
 * 按键映射运行时桥接：DOM 键盘/鼠标事件 → KeymapEngine → session 注入触控。
 * FPS 视角用 Pointer Lock 捕获鼠标相对位移。
 */
export class KeymapBridge {
  private _engine: KeymapEngine
  private _session: ScrcpySession
  private _canvas: HTMLCanvasElement | null = null

  private _onKeyDown = (e: KeyboardEvent) => {
    if (this._engine.handleKeyDown(e.code)) e.preventDefault()
  }
  private _onKeyUp = (e: KeyboardEvent) => {
    if (this._engine.handleKeyUp(e.code)) e.preventDefault()
  }
  private _onMouseMove = (e: MouseEvent) => {
    this._engine.handleMouseMove(e.movementX, e.movementY)
  }

  constructor(scheme: KeymapScheme, session: ScrcpySession) {
    this._session = session
    const sink: TouchSink = {
      touch: (action, x01, y01, pointerId) => {
        const res = this._session.getResolution()
        const controller = this._session.getController()
        if (!res || !controller) return
        controller.injectTouch(
          action,
          Math.round(x01 * res.width),
          Math.round(y01 * res.height),
          res.width,
          res.height,
          BigInt(pointerId),
        )
      },
    }
    this._engine = new KeymapEngine(scheme, sink)
  }

  attach(canvas: HTMLCanvasElement): void {
    this._canvas = canvas
    canvas.addEventListener('keydown', this._onKeyDown)
    canvas.addEventListener('keyup', this._onKeyUp)
    canvas.addEventListener('mousemove', this._onMouseMove)
    if (!canvas.hasAttribute('tabindex')) canvas.setAttribute('tabindex', '0')
    // 请求指针锁定以捕获 FPS 相对移动（jsdom 无该 API）
    if (typeof canvas.requestPointerLock === 'function') {
      canvas.requestPointerLock()
    }
  }

  detach(): void {
    if (!this._canvas) return
    const canvas = this._canvas
    canvas.removeEventListener('keydown', this._onKeyDown)
    canvas.removeEventListener('keyup', this._onKeyUp)
    canvas.removeEventListener('mousemove', this._onMouseMove)
    this._engine.reset()
    if (typeof document !== 'undefined' && document.exitPointerLock) {
      document.exitPointerLock()
    }
    this._canvas = null
  }

  isAttached(): boolean {
    return this._canvas !== null
  }
}
