import { describe, expect, it } from 'vitest'
import { mapMouseToDevice, mapKeyToAndroid } from './input-mapper'

describe('mapMouseToDevice', () => {
  it('将 canvas 中心点映射到设备中心', () => {
    const result = mapMouseToDevice(
      { clientX: 150, clientY: 200 },
      { left: 100, top: 100, width: 100, height: 200 } as DOMRect,
      1080,
      1920,
    )
    expect(result).toEqual({ x: 540, y: 960 })
  })

  it('将 canvas 左上角映射到设备 (0, 0)', () => {
    const result = mapMouseToDevice(
      { clientX: 0, clientY: 0 },
      { left: 0, top: 0, width: 200, height: 400 } as DOMRect,
      1080,
      1920,
    )
    expect(result).toEqual({ x: 0, y: 0 })
  })

  it('将 canvas 右下角映射到设备最大坐标', () => {
    const result = mapMouseToDevice(
      { clientX: 200, clientY: 400 },
      { left: 0, top: 0, width: 200, height: 400 } as DOMRect,
      1080,
      1920,
    )
    expect(result).toEqual({ x: 1080, y: 1920 })
  })

  it('clamp 超出 canvas 范围的坐标', () => {
    const result = mapMouseToDevice(
      { clientX: -10, clientY: 500 },
      { left: 0, top: 0, width: 200, height: 400 } as DOMRect,
      1080,
      1920,
    )
    expect(result.x).toBe(0)
    expect(result.y).toBe(1920)
  })
})

describe('mapKeyToAndroid', () => {
  it('映射 Enter', () => {
    expect(mapKeyToAndroid('Enter')).toBe(66)
  })

  it('映射 Backspace', () => {
    expect(mapKeyToAndroid('Backspace')).toBe(67)
  })

  it('映射 Escape 到 Back', () => {
    expect(mapKeyToAndroid('Escape')).toBe(4)
  })

  it('映射字母键 A', () => {
    expect(mapKeyToAndroid('KeyA')).toBe(29)
  })

  it('映射数字键 0', () => {
    expect(mapKeyToAndroid('Digit0')).toBe(7)
  })

  it('未知按键返回 null', () => {
    expect(mapKeyToAndroid('UnknownKey')).toBeNull()
  })
})
