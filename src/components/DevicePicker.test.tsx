import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DevicePicker } from './DevicePicker'

describe('DevicePicker', () => {
  it('渲染连接设备按钮', () => {
    render(<DevicePicker onConnect={vi.fn()} connecting={false} />)
    expect(screen.getByRole('button', { name: '连接设备' })).toBeInTheDocument()
  })

  it('点击触发 onConnect', async () => {
    const user = userEvent.setup()
    const onConnect = vi.fn()
    render(<DevicePicker onConnect={onConnect} connecting={false} />)

    await user.click(screen.getByRole('button', { name: '连接设备' }))

    expect(onConnect).toHaveBeenCalledOnce()
  })

  it('连接中显示 loading 状态', () => {
    render(<DevicePicker onConnect={vi.fn()} connecting={true} />)
    const button = screen.getByRole('button', { name: '连接中…' })
    expect(button).toBeDisabled()
  })

  it('显示错误消息', () => {
    render(
      <DevicePicker
        onConnect={vi.fn()}
        connecting={false}
        error={{ code: 'no_device_selected', message: '未选择设备' }}
      />,
    )
    expect(screen.getByText('未选择设备')).toBeInTheDocument()
  })
})
