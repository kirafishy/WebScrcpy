import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MirrorToolbar } from './MirrorToolbar'

function renderToolbar(overrides = {}) {
  const handlers = {
    onOpenScreen: vi.fn(),
    onCloseScreen: vi.fn(),
    onPower: vi.fn(),
    onVolumeUp: vi.fn(),
    onVolumeDown: vi.fn(),
    onAppSwitch: vi.fn(),
    onHome: vi.fn(),
    onBack: vi.fn(),
    onMenu: vi.fn(),
    onRotate: vi.fn(),
    onScreenshot: vi.fn(),
    ...overrides,
  }
  render(<MirrorToolbar {...handlers} />)
  return handlers
}

describe('MirrorToolbar', () => {
  const buttons: Array<[string, keyof ReturnType<typeof Object>]> = [
    ['打开屏幕', 'onOpenScreen'],
    ['关闭屏幕', 'onCloseScreen'],
    ['电源键', 'onPower'],
    ['音量+', 'onVolumeUp'],
    ['音量-', 'onVolumeDown'],
    ['切换应用', 'onAppSwitch'],
    ['HOME', 'onHome'],
    ['后退', 'onBack'],
    ['菜单', 'onMenu'],
    ['旋转屏幕', 'onRotate'],
    ['截图', 'onScreenshot'],
  ]

  it.each(buttons)('渲染并触发「%s」按钮', (label, handlerKey) => {
    const handlers = renderToolbar()
    const btn = screen.getByRole('button', { name: label })
    expect(btn).toBeDefined()
    fireEvent.click(btn)
    expect((handlers as Record<string, ReturnType<typeof vi.fn>>)[handlerKey as string]).toHaveBeenCalledOnce()
  })

  it('渲染全部 11 个按钮', () => {
    renderToolbar()
    expect(screen.getAllByRole('button')).toHaveLength(11)
  })
})
