import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { FileTree } from './FileTree'
import type { FileEntry, FileService } from '../files/file-service'

function entry(name: string, isDirectory: boolean): FileEntry {
  return { name, path: `/sdcard/${name}`, isDirectory, size: 100, mtime: 0 }
}

function createMockService(entries: FileEntry[]): FileService {
  return {
    list: vi.fn(async () => entries),
    pull: vi.fn(async () => new Blob(['x'])),
    push: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
    install: vi.fn(async () => 'Success'),
  }
}

describe('FileTree', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('挂载后加载并渲染根目录条目', async () => {
    const service = createMockService([entry('Download', true), entry('a.txt', false)])
    render(<FileTree service={service} rootPath="/sdcard/" />)
    await waitFor(() => expect(screen.getByText('Download')).toBeDefined())
    expect(screen.getByText('a.txt')).toBeDefined()
    expect(service.list).toHaveBeenCalledWith('/sdcard/')
  })

  it('默认隐藏点开头文件，开关后显示', async () => {
    const service = createMockService([entry('.hidden', false), entry('visible.txt', false)])
    render(<FileTree service={service} rootPath="/sdcard/" />)
    await waitFor(() => expect(screen.getByText('visible.txt')).toBeDefined())
    expect(screen.queryByText('.hidden')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '显示隐藏文件' }))
    expect(screen.getByText('.hidden')).toBeDefined()
  })

  it('点击目录加载子目录', async () => {
    const service = createMockService([entry('Download', true)])
    render(<FileTree service={service} rootPath="/sdcard/" />)
    await waitFor(() => expect(screen.getByText('Download')).toBeDefined())
    fireEvent.click(screen.getByText('Download'))
    await waitFor(() => expect(service.list).toHaveBeenCalledWith('/sdcard/Download'))
  })

  it('点击文件下载按钮触发 pull', async () => {
    const service = createMockService([entry('a.txt', false)])
    // jsdom 无 createObjectURL
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:x')
    globalThis.URL.revokeObjectURL = vi.fn()
    render(<FileTree service={service} rootPath="/sdcard/" />)
    await waitFor(() => expect(screen.getByText('a.txt')).toBeDefined())
    fireEvent.click(screen.getByRole('button', { name: '下载 a.txt' }))
    await waitFor(() => expect(service.pull).toHaveBeenCalledWith('/sdcard/a.txt'))
  })

  it('删除按钮经确认后触发 remove', async () => {
    const service = createMockService([entry('a.txt', false)])
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<FileTree service={service} rootPath="/sdcard/" />)
    await waitFor(() => expect(screen.getByText('a.txt')).toBeDefined())
    fireEvent.click(screen.getByRole('button', { name: '删除 a.txt' }))
    await waitFor(() => expect(service.remove).toHaveBeenCalledWith('/sdcard/a.txt'))
  })

  it('删除取消时不触发 remove', async () => {
    const service = createMockService([entry('a.txt', false)])
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<FileTree service={service} rootPath="/sdcard/" />)
    await waitFor(() => expect(screen.getByText('a.txt')).toBeDefined())
    fireEvent.click(screen.getByRole('button', { name: '删除 a.txt' }))
    expect(service.remove).not.toHaveBeenCalled()
  })

  it('刷新按钮重新加载当前目录', async () => {
    const service = createMockService([entry('a.txt', false)])
    render(<FileTree service={service} rootPath="/sdcard/" />)
    await waitFor(() => expect(screen.getByText('a.txt')).toBeDefined())
    fireEvent.click(screen.getByRole('button', { name: '刷新' }))
    await waitFor(() => expect((service.list as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(2))
  })
})
