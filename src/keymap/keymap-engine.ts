import {
  KEYMAP_DEFAULT_RADIUS,
  KEYMAP_DEFAULT_SENSITIVITY,
  type KeymapControl,
  type KeymapScheme,
  type TouchSink,
} from './types'

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

interface ActiveState {
  pointerId: number
  // joystick：当前按下的方向集合
  dirs?: Set<'up' | 'down' | 'left' | 'right'>
  // fps：累加位移与是否已 down
  fpsDown?: boolean
}

/**
 * 按键映射引擎（纯逻辑，不碰 DOM）。
 * 接收 KeymapScheme + TouchSink，将键盘/鼠标动作翻译成相对坐标多点触控。
 */
export class KeymapEngine {
  private _scheme: KeymapScheme
  private _sink: TouchSink
  private _getAspectRatio: () => number
  // control.id → 分配的 pointerId
  private _pointerIds = new Map<string, number>()
  // control.id → 运行状态
  private _active = new Map<string, ActiveState>()
  // 反查：单键 → control（tap）；方向键 → control（joystick）
  private _keyToControl = new Map<string, KeymapControl>()
  private _fpsControl: KeymapControl | null = null

  /** @param getAspectRatio 返回 width/height，用于修正摇杆斜向像素距离 */
  constructor(scheme: KeymapScheme, sink: TouchSink, getAspectRatio: () => number = () => 1) {
    this._scheme = scheme
    this._sink = sink
    this._getAspectRatio = getAspectRatio
    let nextId = 1
    for (const c of scheme.controls) {
      this._pointerIds.set(c.id, nextId++)
      if (c.type === 'tap') {
        this._keyToControl.set(c.key, c)
      } else if (c.type === 'joystick' && c.keys) {
        for (const k of [c.keys.up, c.keys.down, c.keys.left, c.keys.right]) {
          this._keyToControl.set(k, c)
        }
      } else if (c.type === 'fps') {
        this._fpsControl = c
      }
    }
  }

  handleKeyDown(code: string): boolean {
    const control = this._keyToControl.get(code)
    if (!control) return false
    if (control.type === 'tap') this.tapDown(control)
    else if (control.type === 'joystick') this.joystickKey(control, code, true)
    return true
  }

  handleKeyUp(code: string): boolean {
    const control = this._keyToControl.get(code)
    if (!control) return false
    if (control.type === 'tap') this.tapUp(control)
    else if (control.type === 'joystick') this.joystickKey(control, code, false)
    return true
  }

  handleMouseMove(dx: number, dy: number): void {
    const control = this._fpsControl
    if (!control) return
    const pointerId = this._pointerIds.get(control.id)!
    const sens = (control.sensitivity ?? KEYMAP_DEFAULT_SENSITIVITY) * 0.0015
    let state = this._active.get(control.id)
    if (!state) {
      state = { pointerId, fpsDown: false }
      this._active.set(control.id, state)
    }
    if (!state.fpsDown) {
      this._sink.touch('down', control.x, control.y, pointerId)
      state.fpsDown = true
      // 起始位置记录在 control 锚点
      this._fpsX = control.x
      this._fpsY = control.y
    }
    this._fpsX = clamp01(this._fpsX + dx * sens)
    this._fpsY = clamp01(this._fpsY + dy * sens)
    this._sink.touch('move', this._fpsX, this._fpsY, pointerId)
  }

  reset(): void {
    for (const [id, state] of this._active) {
      const control = this._scheme.controls.find((c) => c.id === id)
      const x = control?.x ?? 0.5
      const y = control?.y ?? 0.5
      this._sink.touch('up', x, y, state.pointerId)
    }
    this._active.clear()
  }

  private _fpsX = 0.5
  private _fpsY = 0.5

  private tapDown(control: KeymapControl): void {
    if (this._active.has(control.id)) return
    const pointerId = this._pointerIds.get(control.id)!
    this._active.set(control.id, { pointerId })
    this._sink.touch('down', control.x, control.y, pointerId)
  }

  private tapUp(control: KeymapControl): void {
    const state = this._active.get(control.id)
    if (!state) return
    this._sink.touch('up', control.x, control.y, state.pointerId)
    this._active.delete(control.id)
  }

  private joystickKey(control: KeymapControl, code: string, down: boolean): void {
    const keys = control.keys!
    const dir =
      code === keys.up ? 'up' : code === keys.down ? 'down' : code === keys.left ? 'left' : 'right'
    const pointerId = this._pointerIds.get(control.id)!
    let state = this._active.get(control.id)

    if (down) {
      if (!state) {
        state = { pointerId, dirs: new Set() }
        this._active.set(control.id, state)
        this._sink.touch('down', control.x, control.y, pointerId)
      }
      state.dirs!.add(dir)
    } else {
      if (!state) return
      state.dirs!.delete(dir)
    }

    if (state && state.dirs && state.dirs.size > 0) {
      const { ox, oy } = this.joystickOffset(state.dirs, control)
      this._sink.touch('move', clamp01(control.x + ox), clamp01(control.y + oy), pointerId)
    } else if (state) {
      // 全松开 → 回中再 up
      this._sink.touch('move', control.x, control.y, pointerId)
      this._sink.touch('up', control.x, control.y, pointerId)
      this._active.delete(control.id)
    }
  }

  private joystickOffset(dirs: Set<string>, control: KeymapControl) {
    const r = control.radius ?? KEYMAP_DEFAULT_RADIUS
    // 修正宽高比：相同的相对坐标 r，注入设备后 y 方向像素 = r*height，x = r*width
    // 竖屏时 height > width，斜向会偏垂直。用 width/height 压缩 oy 使像素距离相等。
    const ar = this._getAspectRatio() // width/height，竖屏 < 1
    let vx = 0
    let vy = 0
    if (dirs.has('up')) vy -= 1
    if (dirs.has('down')) vy += 1
    if (dirs.has('left')) vx -= 1
    if (dirs.has('right')) vx += 1
    const len = Math.hypot(vx, vy)
    if (len === 0) return { ox: 0, oy: 0 }
    return { ox: (vx / len) * r, oy: (vy / len) * r * ar }
  }
}
