import { createStore } from 'zustand/vanilla'
import type { AdbTransportService } from '../adb/transport'
import type { ConnectionState, DeviceError, DeviceInfo } from '../adb/types'
import { DeviceSession } from './session'

export interface DeviceEntry {
  info: DeviceInfo
  state: ConnectionState
  session: DeviceSession
}

export interface DeviceState {
  devices: Map<string, DeviceEntry>
  lastError: DeviceError | null
  connecting: boolean
  connectDevice(): Promise<void>
  disconnectDevice(serial: string): Promise<void>
  clearError(): void
}

export function createDeviceStore(transport: AdbTransportService) {
  return createStore<DeviceState>((set, get) => ({
    devices: new Map(),
    lastError: null,
    connecting: false,

    async connectDevice() {
      set({ connecting: true, lastError: null })
      const session = new DeviceSession()

      try {
        session.onStateChange = (state) => {
          const { devices } = get()
          const serial = session.info?.serial
          if (serial && devices.has(serial)) {
            const updated = new Map(devices)
            const entry = updated.get(serial)!
            updated.set(serial, { ...entry, state })
            if (state === 'disconnected') {
              updated.delete(serial)
            }
            set({ devices: updated })
          }
        }

        await session.connect(transport)
        const info = session.info!
        const devices = new Map(get().devices)
        devices.set(info.serial, { info, state: 'connected', session })
        set({ devices, connecting: false })
      } catch (error) {
        set({ connecting: false, lastError: error as DeviceError })
      }
    },

    async disconnectDevice(serial: string) {
      const { devices } = get()
      const entry = devices.get(serial)
      if (!entry) return
      await entry.session.disconnect()
      const updated = new Map(devices)
      updated.delete(serial)
      set({ devices: updated })
    },

    clearError() {
      set({ lastError: null })
    },
  }))
}
