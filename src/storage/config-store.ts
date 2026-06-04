import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ScrcpyStartOptions } from '../scrcpy/types'
import type { KeymapScheme } from '../keymap/types'

export interface DeviceConfig {
  serial: string
  options: Required<ScrcpyStartOptions>
  updatedAt: number
}

/** 一台设备的按键映射方案集合 */
export interface DeviceKeymaps {
  serial: string
  schemes: KeymapScheme[]
  updatedAt: number
}

export interface ConfigStore {
  getDeviceConfig(serial: string): Promise<DeviceConfig | undefined>
  saveDeviceConfig(config: DeviceConfig): Promise<void>
  listDeviceConfigs(): Promise<DeviceConfig[]>
  deleteDeviceConfig(serial: string): Promise<void>
  getKeymaps(serial: string): Promise<KeymapScheme[]>
  saveKeymaps(serial: string, schemes: KeymapScheme[]): Promise<void>
}

interface WebScrcpyDB extends DBSchema {
  deviceConfigs: {
    key: string
    value: DeviceConfig
  }
  keymaps: {
    key: string
    value: DeviceKeymaps
  }
}

const DB_NAME = 'webscrcpy'
const DB_VERSION = 2
const STORE_NAME = 'deviceConfigs'
const KEYMAP_STORE = 'keymaps'

function getDB(): Promise<IDBPDatabase<WebScrcpyDB>> {
  return openDB<WebScrcpyDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'serial' })
      }
      if (!db.objectStoreNames.contains(KEYMAP_STORE)) {
        db.createObjectStore(KEYMAP_STORE, { keyPath: 'serial' })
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

    async getKeymaps(serial: string): Promise<KeymapScheme[]> {
      const db = await getDB()
      const entry = await db.get(KEYMAP_STORE, serial)
      return entry?.schemes ?? []
    },

    async saveKeymaps(serial: string, schemes: KeymapScheme[]): Promise<void> {
      const db = await getDB()
      await db.put(KEYMAP_STORE, { serial, schemes, updatedAt: Date.now() })
    },
  }
}

