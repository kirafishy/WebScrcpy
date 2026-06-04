import 'fake-indexeddb/auto'
import { describe, expect, it, beforeEach } from 'vitest'
import { createConfigStore } from './config-store'
import type { DeviceConfig } from './config-store'

function makeConfig(serial: string): DeviceConfig {
  return {
    serial,
    options: { maxSize: 1920, maxFps: 60, bitRate: 8_000_000, videoCodec: 'h264', audio: true, audioCodec: 'opus' },
    updatedAt: 1000,
  }
}

describe('ConfigStore', () => {
  let store: ReturnType<typeof createConfigStore>

  beforeEach(async () => {
    // 每个测试用全新数据库名，避免相互污染
    store = createConfigStore()
    // 清理已有数据
    const all = await store.listDeviceConfigs()
    await Promise.all(all.map((c) => store.deleteDeviceConfig(c.serial)))
  })

  it('save 后 get 能取回相同配置', async () => {
    const config = makeConfig('device-a')
    await store.saveDeviceConfig(config)
    const got = await store.getDeviceConfig('device-a')
    expect(got).toEqual(config)
  })

  it('get 不存在的 serial 返回 undefined', async () => {
    const got = await store.getDeviceConfig('nonexistent')
    expect(got).toBeUndefined()
  })

  it('save 同 serial 覆盖更新', async () => {
    await store.saveDeviceConfig(makeConfig('device-b'))
    const updated: DeviceConfig = {
      serial: 'device-b',
      options: { maxSize: 1280, maxFps: 30, bitRate: 4_000_000, videoCodec: 'h264', audio: false, audioCodec: 'opus' },
      updatedAt: 2000,
    }
    await store.saveDeviceConfig(updated)
    const got = await store.getDeviceConfig('device-b')
    expect(got).toEqual(updated)
  })

  it('list 返回所有配置', async () => {
    await store.saveDeviceConfig(makeConfig('d1'))
    await store.saveDeviceConfig(makeConfig('d2'))
    const all = await store.listDeviceConfigs()
    const serials = all.map((c) => c.serial).sort()
    expect(serials).toEqual(['d1', 'd2'])
  })

  it('delete 移除配置', async () => {
    await store.saveDeviceConfig(makeConfig('d3'))
    await store.deleteDeviceConfig('d3')
    const got = await store.getDeviceConfig('d3')
    expect(got).toBeUndefined()
  })
})
