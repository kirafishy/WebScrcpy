import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ThemeSelect } from './ThemeSelect'

describe('ThemeSelect', () => {
  it('显示当前主题选项', () => {
    render(<ThemeSelect mode="unity" onChange={vi.fn()} />)

    expect(screen.getByLabelText('主题')).toHaveValue('unity')
  })

  it('提供所有主题选项', () => {
    render(<ThemeSelect mode="unity" onChange={vi.fn()} />)

    expect(screen.getByRole('option', { name: 'Unity' })).toHaveValue('unity')
    expect(screen.getByRole('option', { name: '白天' })).toHaveValue('light')
    expect(screen.getByRole('option', { name: '黑夜' })).toHaveValue('dark')
    expect(screen.getByRole('option', { name: '跟随系统' })).toHaveValue('follow')
  })

  it('选择主题时通知上层', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<ThemeSelect mode="unity" onChange={onChange} />)

    await user.selectOptions(screen.getByLabelText('主题'), 'dark')

    expect(onChange).toHaveBeenCalledWith('dark')
  })
})
