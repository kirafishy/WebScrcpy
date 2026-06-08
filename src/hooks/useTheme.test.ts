import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTheme } from './useTheme'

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

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    delete document.documentElement.dataset.themeMode
    vi.restoreAllMocks()
    mockColorScheme(false)
  })

  it('默认使用 Unity 模式', () => {
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('unity')
    expect(result.current.resolvedTheme).toBe('unity')
    expect(document.documentElement.dataset.theme).toBe('unity')
    expect(document.documentElement.dataset.themeMode).toBe('unity')
  })

  it('从 localStorage 恢复 dark 模式', () => {
    localStorage.setItem('themeMode', 'dark')
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('dark')
    expect(result.current.resolvedTheme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.themeMode).toBe('dark')
  })

  it('从 localStorage 恢复 light 模式', () => {
    localStorage.setItem('themeMode', 'light')
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('light')
    expect(result.current.resolvedTheme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.themeMode).toBe('light')
  })

  it('从 localStorage 恢复 follow 模式并跟随系统深色', () => {
    mockColorScheme(true)
    localStorage.setItem('themeMode', 'follow')
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('follow')
    expect(result.current.resolvedTheme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.themeMode).toBe('follow')
  })

  it('从 localStorage 恢复 Unity 模式', () => {
    localStorage.setItem('themeMode', 'unity')
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('unity')
    expect(result.current.resolvedTheme).toBe('unity')
    expect(document.documentElement.dataset.theme).toBe('unity')
    expect(document.documentElement.dataset.themeMode).toBe('unity')
  })

  it('非法 localStorage 模式回退到 Unity', () => {
    localStorage.setItem('themeMode', 'unknown')
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('unity')
    expect(result.current.resolvedTheme).toBe('unity')
    expect(document.documentElement.dataset.theme).toBe('unity')
    expect(document.documentElement.dataset.themeMode).toBe('unity')
  })

  it('setMode 直接设置主题并持久化', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.setMode('dark'))

    expect(result.current.mode).toBe('dark')
    expect(result.current.resolvedTheme).toBe('dark')
    expect(localStorage.getItem('themeMode')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.themeMode).toBe('dark')
  })

  it('cycleTheme 循环切换 unity→follow→light→dark→unity', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.cycleTheme())
    expect(result.current.mode).toBe('follow')
    expect(result.current.resolvedTheme).toBe('light')

    act(() => result.current.cycleTheme())
    expect(result.current.mode).toBe('light')
    expect(result.current.resolvedTheme).toBe('light')

    act(() => result.current.cycleTheme())
    expect(result.current.mode).toBe('dark')
    expect(result.current.resolvedTheme).toBe('dark')

    act(() => result.current.cycleTheme())
    expect(result.current.mode).toBe('unity')
    expect(result.current.resolvedTheme).toBe('unity')
  })

  it('切换后持久化到 localStorage', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.cycleTheme())

    expect(localStorage.getItem('themeMode')).toBe('follow')
  })
})

