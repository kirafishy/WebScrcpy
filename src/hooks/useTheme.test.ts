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

  it('默认使用 follow 模式并跟随系统浅色', () => {
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('follow')
    expect(result.current.resolvedTheme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.themeMode).toBe('follow')
  })

  it('从 localStorage 恢复模式', () => {
    localStorage.setItem('themeMode', 'dark')
    const { result } = renderHook(() => useTheme())

    expect(result.current.mode).toBe('dark')
    expect(result.current.resolvedTheme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.themeMode).toBe('dark')
  })

  it('cycleTheme 循环切换 follow→light→dark→follow', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.cycleTheme())
    expect(result.current.mode).toBe('light')
    expect(result.current.resolvedTheme).toBe('light')

    act(() => result.current.cycleTheme())
    expect(result.current.mode).toBe('dark')
    expect(result.current.resolvedTheme).toBe('dark')

    act(() => result.current.cycleTheme())
    expect(result.current.mode).toBe('follow')
    expect(result.current.resolvedTheme).toBe('light')
  })

  it('切换后持久化到 localStorage', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.cycleTheme())

    expect(localStorage.getItem('themeMode')).toBe('light')
  })
})

