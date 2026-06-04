import { describe, expect, it, vi } from 'vitest'
import { createFileService } from './file-service'

// LinuxFileType: Directory=4, File=8, Link=10
function makeEntry(name: string, type: number, size = 0, mtime = 0) {
  return { name, type, size: BigInt(size), mtime: BigInt(mtime), mode: 0, permission: 0 }
}

function createMockAdb(entries: ReturnType<typeof makeEntry>[] = []) {
  const sync = {
    readdir: vi.fn(async () => entries),
    read: vi.fn(() => new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new Uint8Array([1, 2, 3]))
        c.close()
      },
    })),
    write: vi.fn(async (_opts: { filename: string; file: unknown }) => {}),
    dispose: vi.fn(async () => {}),
  }
  const adb = {
    sync: vi.fn(async () => sync),
    createSocketAndWait: vi.fn(async (_cmd: string) => 'Success\n'),
  }
  return { adb, sync }
}

describe('FileService', () => {
  it('list 解析目录条目，过滤 . 和 ..，目录优先排序', async () => {
    const { adb } = createMockAdb([
      makeEntry('.', 4),
      makeEntry('..', 4),
      makeEntry('zfile.txt', 8, 100),
      makeEntry('adir', 4),
      makeEntry('afile.txt', 8, 50),
    ])
    const fs = createFileService(adb as any)
    const result = await fs.list('/sdcard/')
    const names = result.map((e) => e.name)
    // 目录优先，组内按名排序；. 和 .. 过滤
    expect(names).toEqual(['adir', 'afile.txt', 'zfile.txt'])
    expect(result[0].isDirectory).toBe(true)
    expect(result[0].path).toBe('/sdcard/adir')
  })

  it('list 常用目录 Download/DCIM/Pictures 置顶', async () => {
    const { adb } = createMockAdb([
      makeEntry('Android', 4),
      makeEntry('Pictures', 4),
      makeEntry('Download', 4),
      makeEntry('DCIM', 4),
      makeEntry('Music', 4),
    ])
    const fs = createFileService(adb as any)
    const names = (await fs.list('/sdcard/')).map((e) => e.name)
    expect(names.slice(0, 3)).toEqual(['Download', 'DCIM', 'Pictures'])
    // 其余目录按名排在后面
    expect(names.slice(3)).toEqual(['Android', 'Music'])
  })

  it('list 标记文件大小与类型', async () => {
    const { adb } = createMockAdb([makeEntry('a.txt', 8, 123, 456)])
    const fs = createFileService(adb as any)
    const [entry] = await fs.list('/sdcard/')
    expect(entry.isDirectory).toBe(false)
    expect(entry.size).toBe(123)
    expect(entry.mtime).toBe(456)
  })

  it('pull 读取文件返回 Blob', async () => {
    const { adb, sync } = createMockAdb()
    const fs = createFileService(adb as any)
    const blob = await fs.pull('/sdcard/a.txt')
    expect(sync.read).toHaveBeenCalledWith('/sdcard/a.txt')
    expect(blob).toBeInstanceOf(Blob)
    expect(blob.size).toBe(3)
  })

  it('push 上传文件到目标路径', async () => {
    const { adb, sync } = createMockAdb()
    const fs = createFileService(adb as any)
    const file = new File([new Uint8Array([9, 9])], 'up.txt')
    await fs.push('/sdcard/Download/up.txt', file)
    expect(sync.write).toHaveBeenCalledWith(
      expect.objectContaining({ filename: '/sdcard/Download/up.txt' }),
    )
  })

  it('remove 执行 rm 命令', async () => {
    const { adb } = createMockAdb()
    const fs = createFileService(adb as any)
    await fs.remove('/sdcard/a.txt')
    const cmd = adb.createSocketAndWait.mock.calls[0][0]
    expect(cmd).toContain('rm')
    expect(cmd).toContain('/sdcard/a.txt')
  })

  it('install 推送 APK 并执行 pm install', async () => {
    const { adb, sync } = createMockAdb()
    const fs = createFileService(adb as any)
    const apk = new File([new Uint8Array([1])], 'app.apk')
    const result = await fs.install(apk)
    expect(sync.write).toHaveBeenCalled()
    const cmds = adb.createSocketAndWait.mock.calls.map((c: unknown[]) => c[0] as string)
    expect(cmds.some((c) => c.includes('pm install'))).toBe(true)
    expect(result).toContain('Success')
  })
})
