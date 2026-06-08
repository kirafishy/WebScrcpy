import { describe, expect, it, vi } from 'vitest'
import { mapImagePointToDevice } from './coordinate-mapper'
import { captureCanvasScreenshot } from './screenshot'

describe('mapImagePointToDevice', () => {
  it('把截图中心点映射到设备中心点', () => {
    const point = mapImagePointToDevice(
      { x: 270, y: 480 },
      { dataUrl: 'data:image/png;base64,test', imageWidth: 540, imageHeight: 960 },
      { width: 1080, height: 1920 },
    )

    expect(point).toEqual({ x: 540, y: 960 })
  })

  it('只使用截图 bitmap 尺寸和设备尺寸，不使用 CSS 尺寸', () => {
    const point = mapImagePointToDevice(
      { x: 100, y: 50 },
      { dataUrl: 'data:image/png;base64,test', imageWidth: 200, imageHeight: 100 },
      { width: 1000, height: 500 },
    )

    expect(point).toEqual({ x: 500, y: 250 })
  })
})

describe('captureCanvasScreenshot', () => {
  it('捕获 canvas dataUrl 并记录 backing bitmap 尺寸', () => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 640
    canvas.toDataURL = vi.fn(() => 'data:image/png;base64,abc')

    expect(captureCanvasScreenshot(canvas)).toEqual({
      dataUrl: 'data:image/png;base64,abc',
      imageWidth: 320,
      imageHeight: 640,
    })
  })

  it('拒绝 0 尺寸 canvas', () => {
    const canvas = document.createElement('canvas')
    canvas.width = 0
    canvas.height = 640

    expect(() => captureCanvasScreenshot(canvas)).toThrow('canvas 尺寸无效')
  })
})
