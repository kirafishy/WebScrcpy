import { AndroidKeyEventMeta } from '@yume-chan/scrcpy'
import { KEYCODE_MAP } from './keycode-map'

/**
 * 将 canvas 上的鼠标坐标转换为设备绝对坐标
 */
export function mapMouseToDevice(
  event: { clientX: number; clientY: number },
  canvasRect: DOMRect,
  deviceWidth: number,
  deviceHeight: number,
): { x: number; y: number } {
  const relativeX = event.clientX - canvasRect.left
  const relativeY = event.clientY - canvasRect.top

  const ratioX = relativeX / canvasRect.width
  const ratioY = relativeY / canvasRect.height

  const x = Math.round(clamp(ratioX * deviceWidth, 0, deviceWidth))
  const y = Math.round(clamp(ratioY * deviceHeight, 0, deviceHeight))

  return { x, y }
}

/**
 * 将 DOM KeyboardEvent.code 映射到 Android keycode
 */
export function mapKeyToAndroid(code: string): number | null {
  return KEYCODE_MAP[code] ?? null
}

/**
 * 从 KeyboardEvent 的修饰键状态计算 Android metaState 位掩码
 */
export function computeMetaState(e: {
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  metaKey: boolean
}): number {
  let meta = 0
  if (e.ctrlKey) meta |= AndroidKeyEventMeta.Ctrl
  if (e.shiftKey) meta |= AndroidKeyEventMeta.Shift
  if (e.altKey) meta |= AndroidKeyEventMeta.Alt
  if (e.metaKey) meta |= AndroidKeyEventMeta.Meta
  return meta
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
