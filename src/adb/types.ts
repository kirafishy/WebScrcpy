export type ConnectionState = 'disconnected' | 'connecting' | 'authenticating' | 'connected'

export interface DeviceInfo {
  serial: string
  model: string
  androidVersion: string
}

export type DeviceError =
  | { code: 'no_device_selected'; message: string }
  | { code: 'permission_denied'; message: string }
  | { code: 'auth_rejected'; message: string }
  | { code: 'connection_failed'; message: string }
  | { code: 'disconnected'; message: string }
