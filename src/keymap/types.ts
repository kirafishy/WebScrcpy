export type KeymapControlType = 'tap' | 'joystick' | 'fps'

export interface KeymapControl {
  id: string
  type: KeymapControlType
  /** 主键（tap/fps 用），如 'KeyE'；摇杆方向键在 keys 里 */
  key: string
  /** 锚点相对坐标 0..1 */
  x: number
  y: number
  /** joystick：四向按键 */
  keys?: { up: string; down: string; left: string; right: string }
  /** joystick：滑动半径 0..1 */
  radius?: number
  /** fps：灵敏度（相对位移倍率） */
  sensitivity?: number
}

export interface KeymapScheme {
  id: string
  name: string
  controls: KeymapControl[]
  /** true = 运行时锁定鼠标（FPS 视角模式）；false = 鼠标自由，可同时点击画面 */
  fpsMode?: boolean
}

/** 引擎注入触控的下游接口，坐标用 0..1 相对值 */
export interface TouchSink {
  touch(action: 'down' | 'move' | 'up', x01: number, y01: number, pointerId: number): void
}

export const KEYMAP_DEFAULT_RADIUS = 0.12
export const KEYMAP_DEFAULT_SENSITIVITY = 1
