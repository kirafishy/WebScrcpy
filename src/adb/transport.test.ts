import { describe, expect, it } from 'vitest'
import { mapErrorToDeviceError } from './transport'

describe('mapErrorToDeviceError', () => {
  it('将 NotFoundError 映射为 no_device_selected', () => {
    const error = new DOMException('No device selected', 'NotFoundError')
    expect(mapErrorToDeviceError(error)).toEqual({
      code: 'no_device_selected',
      message: '未选择设备',
    })
  })

  it('将 SecurityError 映射为 permission_denied', () => {
    const error = new DOMException('Access denied', 'SecurityError')
    expect(mapErrorToDeviceError(error)).toEqual({
      code: 'permission_denied',
      message: '设备访问被拒绝',
    })
  })

  it('将包含 auth 的错误映射为 auth_rejected', () => {
    const error = new Error('ADB auth rejected by device')
    expect(mapErrorToDeviceError(error)).toEqual({
      code: 'auth_rejected',
      message: 'ADB 授权被拒绝，请在设备上确认调试授权',
    })
  })

  it('将未知错误映射为 connection_failed', () => {
    const error = new Error('something unexpected')
    expect(mapErrorToDeviceError(error)).toEqual({
      code: 'connection_failed',
      message: '连接失败',
    })
  })

  it('处理非 Error 类型', () => {
    expect(mapErrorToDeviceError('string error')).toEqual({
      code: 'connection_failed',
      message: '连接失败',
    })
  })
})
