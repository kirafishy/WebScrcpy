import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

function mockColorScheme(prefersDark = false) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: prefersDark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    delete document.documentElement.dataset.themeMode
    vi.restoreAllMocks()
    mockColorScheme(false)
  })

  it('展示三栏布局基础元素', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'WebScrcpy' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '当前主题：跟随系统。点击切换主题。' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '检查 Companion' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '文件浏览器' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '连接设备后开始投屏' })).toBeInTheDocument()
  })

  it('未连接设备时在投屏区提供主要行动入口', async () => {
    const user = userEvent.setup()
    const requestDevice = vi.fn()
    render(<App deviceTransport={{ requestDevice }} />)

    await user.click(screen.getByRole('button', { name: '连接设备' }))

    expect(requestDevice).toHaveBeenCalledOnce()
  })

  it('右侧文件空状态提示连接设备后浏览文件', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: '暂无文件会话' })).toBeInTheDocument()
    expect(screen.getByText('连接设备后可浏览 /sdcard/、上传文件或安装 APK。')).toBeInTheDocument()
  })

  it('右侧按键映射空状态提示连接投屏后编辑', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('tab', { name: '按键映射' }))

    expect(screen.getByRole('heading', { name: '等待投屏画面' })).toBeInTheDocument()
    expect(screen.getByText('开始投屏后，在画面上拖动控件位置并按 ~ 进入映射模式。')).toBeInTheDocument()
  })

  it('点击主题 switch 后循环切换白天、黑夜和跟随模式', async () => {
    const user = userEvent.setup()
    render(<App />)

    const layout = screen.getByTestId('app-layout')
    expect(layout).toHaveAttribute('data-theme-mode', 'follow')
    expect(layout).toHaveAttribute('data-theme', 'light')

    await user.click(screen.getByRole('button', { name: '当前主题：跟随系统。点击切换主题。' }))
    expect(screen.getByRole('button', { name: '当前主题：白天。点击切换主题。' })).toBeInTheDocument()
    expect(layout).toHaveAttribute('data-theme-mode', 'light')
    expect(layout).toHaveAttribute('data-theme', 'light')

    await user.click(screen.getByRole('button', { name: '当前主题：白天。点击切换主题。' }))
    expect(screen.getByRole('button', { name: '当前主题：黑夜。点击切换主题。' })).toBeInTheDocument()
    expect(layout).toHaveAttribute('data-theme-mode', 'dark')
    expect(layout).toHaveAttribute('data-theme', 'dark')

    await user.click(screen.getByRole('button', { name: '当前主题：黑夜。点击切换主题。' }))
    expect(screen.getByRole('button', { name: '当前主题：跟随系统。点击切换主题。' })).toBeInTheDocument()
    expect(layout).toHaveAttribute('data-theme-mode', 'follow')
    expect(layout).toHaveAttribute('data-theme', 'light')
  })

  it('点击后显示 Companion 在线状态', async () => {
    const user = userEvent.setup()
    render(<App checkHealth={vi.fn(async () => ({ status: 'online' as const }))} />)

    await user.click(screen.getByRole('button', { name: '检查 Companion' }))

    expect(await screen.findByText('Companion Service 在线')).toBeInTheDocument()
  })
})
