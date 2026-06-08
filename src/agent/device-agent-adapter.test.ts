import { describe, expect, it, vi } from 'vitest'
import { DeviceAgentAdapter } from './device-agent-adapter'
import type { ScrcpyControllerInterface } from '../scrcpy/types'
import type { ValidatedAgentAction } from './action-types'

function createController(): ScrcpyControllerInterface {
  return {
    injectTouch: vi.fn(),
    injectKeycode: vi.fn(),
    injectScroll: vi.fn(),
    injectText: vi.fn(),
    setScreenPower: vi.fn(),
    backOrScreenOn: vi.fn(),
    resetVideo: vi.fn(),
    setClipboard: vi.fn(),
    rotateDevice: vi.fn(),
  }
}

function createCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 540
  canvas.height = 960
  canvas.toDataURL = vi.fn(() => 'data:image/png;base64,abc')
  return canvas
}

function createAdapter(overrides: Partial<ConstructorParameters<typeof DeviceAgentAdapter>[0]> = {}) {
  const controller = createController()
  const shell = vi.fn(async () => 'mCurrentFocus=Window{abc u0 com.android.settings/.Settings}')
  const session = {
    state: 'streaming' as const,
    getResolution: vi.fn(() => ({ width: 1080, height: 1920 })),
    getController: vi.fn(() => controller),
    pressKey: vi.fn(),
    setDeviceClipboard: vi.fn(),
  }
  const target = {
    serial: 'device-1',
    label: 'Pixel',
    session,
    canvas: createCanvas(),
    connection: { shell },
    ...overrides,
  }

  return { adapter: new DeviceAgentAdapter(target), controller, shell, session, target }
}

function step(action: ValidatedAgentAction['action']): ValidatedAgentAction {
  return { id: 'act_1', action }
}

describe('DeviceAgentAdapter', () => {
  it('从 canvas 和 ADB shell 读取 snapshot', async () => {
    const { adapter, shell } = createAdapter()

    await expect(adapter.snapshot()).resolves.toMatchObject({
      serial: 'device-1',
      label: 'Pixel',
      screenshot: { dataUrl: 'data:image/png;base64,abc', imageWidth: 540, imageHeight: 960 },
      device: { width: 1080, height: 1920 },
      currentApp: 'com.android.settings',
      packageName: 'com.android.settings',
      activity: '.Settings',
    })
    expect(shell).toHaveBeenCalledWith('dumpsys window')
    expect(shell).not.toHaveBeenCalledWith(expect.stringContaining('uiautomator'))
  })

  it('默认不读取 uiautomator 控件树', async () => {
    const { adapter, shell } = createAdapter()

    await adapter.snapshot()

    expect(shell).toHaveBeenCalledTimes(1)
    expect(shell).toHaveBeenCalledWith('dumpsys window')
  })

  it('开启 screenTree 后读取并返回脱敏控件摘要', async () => {
    const shell = vi.fn(async (command: string) => {
      if (command === 'dumpsys window') return 'mCurrentFocus=Window{abc u0 com.android.settings/.Settings}'
      if (command === 'uiautomator dump --compressed /sdcard/window_dump.xml') return 'UI hierchary dumped to: /sdcard/window_dump.xml'
      if (command === 'cat /sdcard/window_dump.xml') {
        return '<hierarchy><node class="android.widget.EditText" text="123456" password="true" bounds="[0,0][100,50]" clickable="true"/><node class="android.widget.Button" text="登录" content-desc="user@example.com" bounds="[0,50][100,100]" clickable="true"/></hierarchy>'
      }
      if (command === 'rm /sdcard/window_dump.xml') return ''
      return ''
    })
    const { adapter } = createAdapter({ connection: { shell } })

    const snapshot = await adapter.snapshot({ includeScreenTree: true })

    expect(shell).toHaveBeenCalledWith('uiautomator dump --compressed /sdcard/window_dump.xml')
    expect(shell).toHaveBeenCalledWith('cat /sdcard/window_dump.xml')
    expect(shell).toHaveBeenCalledWith('rm /sdcard/window_dump.xml')
    expect(snapshot.screenTree).toContain('class=android.widget.EditText')
    expect(snapshot.screenTree).toContain('text=[已脱敏]')
    expect(snapshot.screenTree).toContain('class=android.widget.Button')
    expect(snapshot.screenTree).toContain('text=登录')
    expect(snapshot.screenTree).toContain('content-desc=[已脱敏]')
    expect(snapshot.screenTree).not.toContain('123456')
    expect(snapshot.screenTree).not.toContain('user@example.com')
  })

  it('未 streaming 时 snapshot 抛错', async () => {
    const { adapter } = createAdapter({
      session: {
        state: 'idle',
        getResolution: vi.fn(() => null),
        getController: vi.fn(() => null),
        pressKey: vi.fn(),
        setDeviceClipboard: vi.fn(),
      },
    })

    await expect(adapter.snapshot()).rejects.toThrow('设备未处于投屏状态')
  })

  it('执行 tap 时复用 scrcpy control 坐标系', async () => {
    const { adapter, controller, shell } = createAdapter()

    await expect(adapter.execute(step({ type: 'tap', x: 270, y: 480, reason: '点按钮' }))).resolves.toBe('tap executed at 540,960')

    expect(shell).not.toHaveBeenCalledWith('wm size')
    expect(shell).not.toHaveBeenCalledWith('input tap 540 960')
    expect(controller.injectTouch).toHaveBeenCalledWith('down', 540, 960, 1080, 1920)
    expect(controller.injectTouch).toHaveBeenCalledWith('up', 540, 960, 1080, 1920)
  })

  it('执行 swipe 时复用 scrcpy control 坐标系并保留滑动时长', async () => {
    vi.useFakeTimers()
    const { adapter, controller, shell } = createAdapter()

    try {
      const execution = adapter.execute(step({
        type: 'swipe',
        from: { x: 54, y: 96 },
        to: { x: 270, y: 480 },
        durationMs: 400,
        reason: '滑动',
      }))

      expect(controller.injectTouch).toHaveBeenCalledWith('down', 108, 192, 1080, 1920)
      expect(controller.injectTouch).not.toHaveBeenCalledWith('up', 540, 960, 1080, 1920)

      await vi.advanceTimersByTimeAsync(399)
      expect(controller.injectTouch).not.toHaveBeenCalledWith('up', 540, 960, 1080, 1920)

      await vi.advanceTimersByTimeAsync(1)
      await expect(execution).resolves.toBe('swipe executed from 108,192 to 540,960')

      expect(shell).not.toHaveBeenCalledWith('wm size')
      expect(shell).not.toHaveBeenCalledWith('input swipe 108 192 540 960 400')
      expect(controller.injectTouch).toHaveBeenCalledWith('move', 194, 346, 1080, 1920)
      expect(controller.injectTouch).toHaveBeenCalledWith('move', 281, 499, 1080, 1920)
      expect(controller.injectTouch).toHaveBeenCalledWith('move', 367, 653, 1080, 1920)
      expect(controller.injectTouch).toHaveBeenCalledWith('move', 454, 806, 1080, 1920)
      expect(controller.injectTouch).toHaveBeenCalledWith('move', 540, 960, 1080, 1920)
      expect(controller.injectTouch).toHaveBeenCalledWith('up', 540, 960, 1080, 1920)
    } finally {
      vi.useRealTimers()
    }
  })

  it('执行 back/home/input_text/clipboard 动作', async () => {
    const { adapter, session, controller } = createAdapter()

    await adapter.execute(step({ type: 'back', reason: '返回' }))
    await adapter.execute(step({ type: 'home', reason: '桌面' }))
    await adapter.execute(step({ type: 'input_text', text: 'hello', reason: '输入' }))
    await adapter.execute(step({ type: 'set_clipboard', text: 'clip', paste: true, reason: '剪贴板' }))

    expect(session.pressKey).toHaveBeenCalledWith(4)
    expect(session.pressKey).toHaveBeenCalledWith(3)
    expect(controller.injectText).toHaveBeenCalledWith('hello')
    expect(session.setDeviceClipboard).toHaveBeenCalledWith('clip', true)
  })

  it('执行 open_url 和 launch 时只调用白名单 shell 命令', async () => {
    const { adapter, shell } = createAdapter()

    await adapter.execute(step({ type: 'open_url', url: 'https://example.com/a', reason: '网页' }))
    await adapter.execute(step({ type: 'launch', packageName: 'com.android.settings', reason: '设置' }))

    expect(shell).toHaveBeenCalledWith("am start -a android.intent.action.VIEW -d 'https://example.com/a'")
    expect(shell).toHaveBeenCalledWith("monkey -p 'com.android.settings' -c android.intent.category.LAUNCHER 1")
  })
})
