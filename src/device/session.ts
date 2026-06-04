import type { AdbConnection, AdbTransportService } from '../adb/transport'
import { mapErrorToDeviceError } from '../adb/transport'
import type { ConnectionState, DeviceInfo } from '../adb/types'

export class DeviceSession {
  private _state: ConnectionState = 'disconnected'
  private _info: DeviceInfo | null = null
  private _connection: AdbConnection | null = null

  onStateChange: ((state: ConnectionState) => void) | null = null

  get state(): ConnectionState {
    return this._state
  }

  get info(): DeviceInfo | null {
    return this._info
  }

  async connect(transport: AdbTransportService): Promise<void> {
    this.setState('connecting')
    try {
      const connection = await transport.requestDevice()
      this._connection = connection
      this.setState('authenticating')
      this._info = await connection.getDeviceInfo()
      connection.onDisconnect(() => this.handleDisconnect())
      this.setState('connected')
    } catch (error) {
      this.setState('disconnected')
      throw mapErrorToDeviceError(error)
    }
  }

  async disconnect(): Promise<void> {
    if (this._connection) {
      await this._connection.disconnect()
      this._connection = null
    }
    this._info = null
    this.setState('disconnected')
  }

  private handleDisconnect(): void {
    this._connection = null
    this._info = null
    this.setState('disconnected')
  }

  private setState(state: ConnectionState): void {
    this._state = state
    this.onStateChange?.(state)
  }
}
