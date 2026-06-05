import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeSwitch } from './ThemeSwitch'

describe('ThemeSwitch', () => {
  it('显示当前模式标签', () => {
    render(<ThemeSwitch mode="light" onCycle={vi.fn()} />)
    expect(screen.getByRole('button', { name: '当前主题：白天。点击切换主题。' })).toBeDefined()
  })

  it('点击时调用 onCycle', async () => {
    const onCycle = vi.fn()
    const user = userEvent.setup()
    render(<ThemeSwitch mode="dark" onCycle={onCycle} />)
    await user.click(screen.getByRole('button'))
    expect(onCycle).toHaveBeenCalledOnce()
  })
})
