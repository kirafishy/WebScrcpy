import { describe, expect, it, vi } from 'vitest'
import { checkCompanionHealth } from './companionHealth'

describe('checkCompanionHealth', () => {
  it('返回在线状态', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ ok: true })))

    await expect(checkCompanionHealth(fetcher)).resolves.toEqual({ status: 'online' })
    expect(fetcher).toHaveBeenCalledWith('http://127.0.0.1:8081/healthz')
  })

  it('处理离线状态', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('failed')
    })

    await expect(checkCompanionHealth(fetcher)).resolves.toEqual({
      status: 'offline',
      message: '无法连接 Companion Service',
    })
  })
})
