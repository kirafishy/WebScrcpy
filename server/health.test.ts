import { describe, expect, it } from 'vitest'
import { createHealthResponse } from './health'

describe('createHealthResponse', () => {
  it('返回 Companion 健康状态', () => {
    expect(createHealthResponse()).toEqual({
      ok: true,
      service: 'webscrcpy-companion',
      version: '0.1.0',
    })
  })
})
