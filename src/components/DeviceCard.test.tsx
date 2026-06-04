import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DeviceCard } from './DeviceCard'

describe('DeviceCard', () => {
  const device = {
    serial: 'ABC123',
    model: 'Pixel 7',
    androidVersion: '14',
  }

  it('显示设备信息', () => {
    render(<DeviceCard info={device} state="connected" onDisconnect={vi.fn()} />)

    expect(screen.getByText('Pixel 7')).toBeInTheDocument()
    expect(screen.getByText(/ABC123/)).toBeInTheDocument()
    expect(screen.getByText(/Android 14/)).toBeInTheDocument()
  })

  it('显示连接状态', () => {
    render(<DeviceCard info={device} state="connected" onDisconnect={vi.fn()} />)
    expect(screen.getByText('已连接')).toBeInTheDocument()
  })

  it('点击断开触发 onDisconnect', async () => {
    const user = userEvent.setup()
    const onDisconnect = vi.fn()
    render(<DeviceCard info={device} state="connected" onDisconnect={onDisconnect} />)

    await user.click(screen.getByRole('button', { name: '断开' }))

    expect(onDisconnect).toHaveBeenCalledOnce()
  })
})
