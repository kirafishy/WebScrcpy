import type { AgentPoint } from './action-types'
import type { AgentScreenshot } from './screenshot'

export interface DeviceResolution {
  width: number
  height: number
}

export function mapImagePointToDevice(
  point: AgentPoint,
  screenshot: AgentScreenshot,
  device: DeviceResolution,
): AgentPoint {
  return {
    x: Math.round((point.x / screenshot.imageWidth) * device.width),
    y: Math.round((point.y / screenshot.imageHeight) * device.height),
  }
}

