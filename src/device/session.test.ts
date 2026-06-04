import { describe, expect, it, vi } from 'vitest'
import type { AdbConnection, AdbTransportService } from '../adb/transport'
import type { DeviceInfo } from '../adb/types'
import { DeviceSession } from './session'

function createMockConnection(info: DeviceInfo): AdbConnection {
  return {
    serial: info.serial,
    getDeviceInfo: vi.fn(async () => info),
    shell: vi.fn(async () => ''),
    disconnect: vi.fn(async () => {}),
    onDisconnect: vi.fn(),
  }
}

function createMockTransport(connection: AdbConnection): AdbTransportService {
  return {
    requestDevice: vi.fn(async () => connection),
  }
}

const fakeDevice: DeviceInfo = {
  serial: 'ABC123',
  model: 'Pixel 7',
  androidVersion: '14',
}

describe('DeviceSession', () => {
  it('初始状态为 disconnected', () => {
    const session = new DeviceSession()
    expect(session.state).toBe('disconnected')
  })

  it('connect 成功后状态为 connected 并持有设备信息', async () => {
    const conn = createMockConnection(fakeDevice)
    const transport = createMockTransport(conn)
    const session = new DeviceSession()

    await session.connect(transport)

    expect(session.state).toBe('connected')
    expect(session.info).toEqual(fakeDevice)
    expect(conn.onDisconnect).toHaveBeenCalled()
  })

  it('connect 过程中状态变为 connecting', async () => {
    const states: string[] = []
    const conn = createMockConnection(fakeDevice)
    const transport: AdbTransportService = {
      requestDevice: async () => {
        states.push('during_request')
        return conn
      },
    }
    const session = new DeviceSession()
    session.onStateChange = (s) => states.push(s)

    await session.connect(transport)

    expect(states).toContain('connecting')
    expect(states).toContain('connected')
  })

  it('connect 失败后状态回到 disconnected 并抛出错误', async () => {
    const transport: AdbTransportService = {
      requestDevice: async () => {
        throw new DOMException('No device', 'NotFoundError')
      },
    }
    const session = new DeviceSession()

    await expect(session.connect(transport)).rejects.toThrow()
    expect(session.state).toBe('disconnected')
  })

  it('disconnect 释放连接并重置状态', async () => {
    const conn = createMockConnection(fakeDevice)
    const transport = createMockTransport(conn)
    const session = new DeviceSession()

    await session.connect(transport)
    await session.disconnect()

    expect(session.state).toBe('disconnected')
    expect(session.info).toBeNull()
    expect(conn.disconnect).toHaveBeenCalled()
  })

  it('外部断连触发 onStateChange', async () => {
    let disconnectCallback: (() => void) | undefined
    const conn: AdbConnection = {
      ...createMockConnection(fakeDevice),
      onDisconnect: (cb) => { disconnectCallback = cb },
    }
    const transport = createMockTransport(conn)
    const session = new DeviceSession()
    const states: string[] = []
    session.onStateChange = (s) => states.push(s)

    await session.connect(transport)
    disconnectCallback!()

    expect(session.state).toBe('disconnected')
    expect(states).toContain('disconnected')
  })
})
