import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ScrcpyStartOptions } from '../scrcpy/types'

export interface DeviceConfig {
  serial: string
  options: Required<ScrcpyStartOptions>
  updatedAt: number
}

export interface ConfigStore {
  getDeviceConfig(serial: string): Promise<DeviceConfig | undefined>
  saveDeviceConfig(config: DeviceConfig): Promise<void>
  listDeviceConfigs(): Promise<DeviceConfig[]>
  deleteDeviceConfig(serial: string): Promise<void>
}

interface WebScrcpyDB extends DBSchema {
  deviceConfigs: {
    key: string
    value: DeviceConfig
  }
}

const DB_NAME = 'webscrcpy'
const DB_VERSION = 1
const STORE_NAME = 'deviceConfigs'

function getDB(): Promise<IDBPDatabase<WebScrcpyDB>> {
  return openDB<WebScrcpyDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'serial' })
      }
    },
  })
}

export function createConfigStore(): ConfigStore {
  return {
    async getDeviceConfig(serial: string): Promise<DeviceConfig | undefined> {
      const db = await getDB()
      return db.get(STORE_NAME, serial)
    },

    async saveDeviceConfig(config: DeviceConfig): Promise<void> {
      const db = await getDB()
      await db.put(STORE_NAME, config)
    },

    async listDeviceConfigs(): Promise<DeviceConfig[]> {
      const db = await getDB()
      return db.getAll(STORE_NAME)
    },

    async deleteDeviceConfig(serial: string): Promise<void> {
      const db = await getDB()
      await db.delete(STORE_NAME, serial)
    },
  }
}
