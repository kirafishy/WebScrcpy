import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdbConnection } from './adb/transport'
import type { DeviceInfo } from './adb/types'
import { App } from './App'
import type { ConfigStore } from './storage/config-store'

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

function mockUnityNarrowViewport() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(max-width: 1180px)',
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

const fakeDevice: DeviceInfo = {
  serial: 'ABC123',
  model: 'Pixel 9',
  androidVersion: '15',
}

function createMockConnection(info: DeviceInfo): AdbConnection {
  return {
    serial: info.serial,
    getDeviceInfo: vi.fn(async () => info),
    shell: vi.fn(async () => ''),
    disconnect: vi.fn(async () => {}),
    onDisconnect: vi.fn(),
    getAdb: vi.fn(() => undefined),
  }
}

function createMockConfigStore(): ConfigStore {
  return {
    getDeviceConfig: vi.fn(async () => undefined),
    saveDeviceConfig: vi.fn(async () => {}),
    listDeviceConfigs: vi.fn(async () => []),
    deleteDeviceConfig: vi.fn(async () => {}),
    getKeymaps: vi.fn(async () => []),
    saveKeymaps: vi.fn(async () => {}),
  }
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    delete document.documentElement.dataset.themeMode
    vi.useRealTimers()
    vi.restoreAllMocks()
    mockColorScheme(false)
  })

  it('展示三栏布局基础元素', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'WebScrcpy' })).toBeInTheDocument()
    const settings = screen.getByRole('region', { name: '设置' })
    expect(within(settings).getByLabelText('主题')).toHaveValue('unity')
    expect(screen.queryByRole('button', { name: /当前主题/ })).not.toBeInTheDocument()
    const deviceRegion = screen.getByRole('region', { name: '设备连接' })
    expect(within(deviceRegion).getByLabelText('设备区块图标')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '连接设备' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '检查 Companion' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Companion/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/WiFi/i)).not.toBeInTheDocument()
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

  it('首次连接遇到 Connection closed unexpectedly 时会延迟自动重连一次', async () => {
    const user = userEvent.setup()
    const connection = createMockConnection(fakeDevice)
    const requestDevice = vi
      .fn<() => Promise<AdbConnection>>()
      .mockRejectedValueOnce(new Error('Connection closed unexpectedly'))
      .mockResolvedValueOnce(connection)

    render(
      <App
        deviceTransport={{ requestDevice }}
        configStore={createMockConfigStore()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '连接设备' }))
    expect(requestDevice).toHaveBeenCalledTimes(1)

    await waitFor(() => {
      expect(requestDevice).toHaveBeenCalledTimes(2)
    }, { timeout: 1500 })
    expect(await screen.findByText('Pixel 9')).toBeInTheDocument()
  }, 10000)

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

  it('通过设置下拉切换 Unity、白天、黑夜和跟随模式', async () => {
    const user = userEvent.setup()
    render(<App />)

    const layout = screen.getByTestId('app-layout')
    const settings = screen.getByRole('region', { name: '设置' })
    const themeSelect = within(settings).getByLabelText('主题')

    expect(themeSelect).toHaveValue('unity')
    expect(layout).toHaveAttribute('data-theme-mode', 'unity')
    expect(layout).toHaveAttribute('data-theme', 'unity')
    expect(layout).toHaveClass('app-layout--unity-shell')
    expect(screen.getByLabelText('Unity 主题状态栏')).toBeInTheDocument()
    expect(screen.queryByLabelText('运行指标')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('全局操作')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Unity 主题底部状态')).not.toBeInTheDocument()
    expect(screen.queryByText('UNITY')).not.toBeInTheDocument()
    expect(screen.queryByText('WS')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Unity 主题标识')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unity 折叠左栏' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Unity 折叠右栏' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '折叠右栏' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Unity 折叠左栏' }))
    expect(layout).toHaveAttribute('data-left', 'closed')
    const deviceRegion = screen.getByRole('region', { name: '设备连接' })
    expect(within(deviceRegion).getByLabelText('设备区块图标')).toBeInTheDocument()
    const expandLeftButton = screen.getByRole('button', { name: 'Unity 展开左栏' })
    expect(expandLeftButton).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Unity 折叠左栏' })).not.toBeInTheDocument()

    await user.click(expandLeftButton)
    expect(layout).toHaveAttribute('data-left', 'open')

    await user.selectOptions(themeSelect, 'light')
    expect(themeSelect).toHaveValue('light')
    expect(layout).toHaveAttribute('data-theme-mode', 'light')
    expect(layout).toHaveAttribute('data-theme', 'light')

    await user.selectOptions(themeSelect, 'dark')
    expect(themeSelect).toHaveValue('dark')
    expect(layout).toHaveAttribute('data-theme-mode', 'dark')
    expect(layout).toHaveAttribute('data-theme', 'dark')

    await user.selectOptions(themeSelect, 'follow')
    expect(themeSelect).toHaveValue('follow')
    expect(layout).toHaveAttribute('data-theme-mode', 'follow')
    expect(layout).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem('themeMode')).toBe('follow')
  })

  it('Unity 右栏收起后保留完整 activity bar 作为展开入口', async () => {
    const user = userEvent.setup()
    render(<App />)

    const layout = screen.getByTestId('app-layout')
    await user.click(screen.getByRole('button', { name: '折叠右栏' }))

    expect(layout).toHaveAttribute('data-right', 'closed')
    expect(screen.queryByRole('button', { name: '展开右栏' })).not.toBeInTheDocument()
    const activityBar = screen.getByRole('tablist')
    expect(activityBar).toHaveClass('right-activity-bar')
    expect(within(activityBar).getByRole('tab', { name: 'AI 助手' })).toBeInTheDocument()

    await user.click(within(activityBar).getByRole('tab', { name: 'AI 助手' }))
    expect(layout).toHaveAttribute('data-right', 'open')
    expect(within(activityBar).getByRole('tab', { name: 'AI 助手' })).toHaveAttribute('aria-selected', 'true')
  })

  it('Unity 窄屏首屏默认收起左右抽屉', async () => {
    localStorage.setItem('themeMode', 'unity')
    mockUnityNarrowViewport()

    render(<App />)

    const layout = screen.getByTestId('app-layout')
    expect(layout).toHaveAttribute('data-theme-mode', 'unity')
    expect(layout).toHaveAttribute('data-theme', 'unity')

    await waitFor(() => {
      expect(layout).toHaveAttribute('data-left', 'closed')
      expect(layout).toHaveAttribute('data-right', 'closed')
    })
  })
})
