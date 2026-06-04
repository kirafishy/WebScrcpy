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

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
