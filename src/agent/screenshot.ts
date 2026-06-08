export interface AgentScreenshot {
  dataUrl: string
  imageWidth: number
  imageHeight: number
}

export function captureCanvasScreenshot(canvas: HTMLCanvasElement): AgentScreenshot {
  if (canvas.width <= 0 || canvas.height <= 0) throw new Error('canvas 尺寸无效')
  if (typeof canvas.toDataURL !== 'function') throw new Error('当前浏览器不支持 canvas 截图')

  return {
    dataUrl: canvas.toDataURL('image/png'),
    imageWidth: canvas.width,
    imageHeight: canvas.height,
  }
}

