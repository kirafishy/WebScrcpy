import { describe, expect, it, vi } from 'vitest'
import type { AdbConnection, AdbTransportService } from '../adb/transport'
import type { DeviceInfo } from '../adb/types'
import { createDeviceStore } from './store'

function createMockConnection(info: DeviceInfo): AdbConnection {
  return {
    serial: info.serial,
    getDeviceInfo: vi.fn(async () => info),
    shell: vi.fn(async () => ''),
    disconnect: vi.fn(async () => {}),
    onDisconnect: vi.fn(),
  }
}

const fakeDevice: DeviceInfo = {
  serial: 'ABC123',
  model: 'Pixel 7',
  androidVersion: '14',
}

describe('deviceStore', () => {
  it('connectDevice 成功后 devices 包含新设备', async () => {
    const conn = createMockConnection(fakeDevice)
    const transport: AdbTransportService = {
      requestDevice: vi.fn(async () => conn),
    }
    const store = createDeviceStore(transport)

    await store.getState().connectDevice()

    const devices = store.getState().devices
    expect(devices.size).toBe(1)
    expect(devices.get('ABC123')).toMatchObject({
      info: fakeDevice,
      state: 'connected',
    })
  })

  it('connectDevice 失败后设置 lastError', async () => {
    const transport: AdbTransportService = {
      requestDevice: vi.fn(async () => {
        throw new DOMException('No device', 'NotFoundError')
      }),
    }
    const store = createDeviceStore(transport)

    await store.getState().connectDevice()

    expect(store.getState().devices.size).toBe(0)
    expect(store.getState().lastError).toMatchObject({
      code: 'no_device_selected',
    })
  })

  it('disconnectDevice 移除设备', async () => {
    const conn = createMockConnection(fakeDevice)
    const transport: AdbTransportService = {
      requestDevice: vi.fn(async () => conn),
    }
    const store = createDeviceStore(transport)

    await store.getState().connectDevice()
    await store.getState().disconnectDevice('ABC123')

    expect(store.getState().devices.size).toBe(0)
    expect(conn.disconnect).toHaveBeenCalled()
  })

  it('连接多台设备', async () => {
    const device2: DeviceInfo = { serial: 'DEF456', model: 'Galaxy S24', androidVersion: '15' }
    let callCount = 0
    const transport: AdbTransportService = {
      requestDevice: vi.fn(async () => {
        callCount++
        return callCount === 1
          ? createMockConnection(fakeDevice)
          : createMockConnection(device2)
      }),
    }
    const store = createDeviceStore(transport)

    await store.getState().connectDevice()
    await store.getState().connectDevice()

    expect(store.getState().devices.size).toBe(2)
  })
})
