import type { DeviceError, DeviceInfo } from './types'

export interface AdbConnection {
  serial: string
  getDeviceInfo(): Promise<DeviceInfo>
  shell(command: string): Promise<string>
  disconnect(): Promise<void>
  onDisconnect(callback: () => void): void
  getAdb?(): unknown
}

export interface AdbTransportService {
  requestDevice(): Promise<AdbConnection>
}

export function mapErrorToDeviceError(error: unknown): DeviceError {
  if (error instanceof DOMException) {
    if (error.name === 'NotFoundError') {
      return { code: 'no_device_selected', message: '未选择设备' }
    }
    if (error.name === 'SecurityError') {
      return { code: 'permission_denied', message: '设备访问被拒绝' }
    }
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase()
    if (msg.includes('auth') || msg.includes('rejected')) {
      return { code: 'auth_rejected', message: 'ADB 授权被拒绝，请在设备上确认调试授权' }
    }
  }

  return { code: 'connection_failed', message: '连接失败' }
}
