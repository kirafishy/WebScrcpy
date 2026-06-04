import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('展示三栏布局基础元素', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'WebScrcpy' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '检查 Companion' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '文件' })).toBeInTheDocument()
    expect(screen.getByText('连接设备后自动开始投屏')).toBeInTheDocument()
  })

  it('点击后显示 Companion 在线状态', async () => {
    const user = userEvent.setup()
    render(<App checkHealth={vi.fn(async () => ({ status: 'online' as const }))} />)

    await user.click(screen.getByRole('button', { name: '检查 Companion' }))

    expect(await screen.findByText('Companion Service 在线')).toBeInTheDocument()
  })
})
