import type { Adb } from '@yume-chan/adb'

export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  size: number
  mtime: number
}

export interface FileService {
  list(path: string): Promise<FileEntry[]>
  pull(path: string, onProgress?: (loaded: number, total: number) => void): Promise<Blob>
  push(path: string, file: File, onProgress?: (loaded: number, total: number) => void): Promise<void>
  remove(path: string): Promise<void>
  install(apk: File): Promise<string>
}

// LinuxFileType.Directory = 4
const TYPE_DIRECTORY = 4

const PUSH_DIR = '/sdcard/Download/WebScrcpy'
const APK_TMP = '/data/local/tmp/webscrcpy-install.apk'

// 常用目录置顶顺序
const PINNED_DIRS = ['Download', 'DCIM', 'Pictures']

function joinPath(dir: string, name: string): string {
  return dir.endsWith('/') ? `${dir}${name}` : `${dir}/${name}`
}

// 简单 shell 参数转义：单引号包裹
function shellQuote(arg: string): string {
  return `'${arg.replace(/'/g, "'\\''")}'`
}

// 将 File 转为 ReadableStream<Uint8Array>。优先用 file.stream()，
// 不支持时（如测试环境）回退到 arrayBuffer 单块流。
function fileToStream(file: File): ReadableStream<Uint8Array> {
  if (typeof file.stream === 'function') {
    return file.stream() as unknown as ReadableStream<Uint8Array>
  }
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const buf = await file.arrayBuffer()
      controller.enqueue(new Uint8Array(buf))
      controller.close()
    },
  })
}

export function createFileService(adb: Adb): FileService {
  return {
    async list(path: string): Promise<FileEntry[]> {
      const sync = await adb.sync()
      try {
        const entries = await sync.readdir(path)
        const mapped = entries
          .filter((e) => e.name !== '.' && e.name !== '..')
          .map((e) => ({
            name: e.name,
            path: joinPath(path, e.name),
            isDirectory: e.type === TYPE_DIRECTORY,
            size: Number(e.size),
            mtime: Number(e.mtime),
          }))
        // 目录优先；常用目录置顶；组内按名称排序
        mapped.sort((a, b) => {
          if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1
          const pa = PINNED_DIRS.indexOf(a.name)
          const pb = PINNED_DIRS.indexOf(b.name)
          if (a.isDirectory && b.isDirectory && (pa !== -1 || pb !== -1)) {
            if (pa === -1) return 1
            if (pb === -1) return -1
            return pa - pb
          }
          return a.name.localeCompare(b.name)
        })
        return mapped
      } finally {
        await sync.dispose()
      }
    },

    async pull(path: string, onProgress?: (loaded: number, total: number) => void): Promise<Blob> {
      const sync = await adb.sync()
      try {
        const stream = sync.read(path)
        const chunks: Uint8Array[] = []
        let loaded = 0
        const reader = stream.getReader()
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            if (value) {
              chunks.push(value)
              loaded += value.byteLength
              onProgress?.(loaded, 0)
            }
          }
        } finally {
          reader.releaseLock()
        }
        return new Blob(chunks as BlobPart[])
      } finally {
        await sync.dispose()
      }
    },

    async push(path: string, file: File, onProgress?: (loaded: number, total: number) => void): Promise<void> {
      const sync = await adb.sync()
      try {
        let loaded = 0
        const total = file.size
        const source = fileToStream(file)
        const tracked = new ReadableStream<Uint8Array>({
          async start(controller) {
            const reader = source.getReader()
            try {
              while (true) {
                const { done, value } = await reader.read()
                if (done) { controller.close(); break }
                if (value) {
                  loaded += value.byteLength
                  onProgress?.(loaded, total)
                  controller.enqueue(value)
                }
              }
            } catch (e) {
              controller.error(e)
            } finally {
              reader.releaseLock()
            }
          },
        })
        await sync.write({
          filename: path,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          file: tracked as any,
        })
      } finally {
        await sync.dispose()
      }
    },

    async remove(path: string): Promise<void> {
      await adb.createSocketAndWait(`shell:rm -rf ${shellQuote(path)}`)
    },

    async install(apk: File): Promise<string> {
      // 1. 推送 APK 到临时路径
      const sync = await adb.sync()
      try {
        await sync.write({
          filename: APK_TMP,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          file: fileToStream(apk) as any,
        })
      } finally {
        await sync.dispose()
      }
      // 2. pm install -r 安装
      const output = await adb.createSocketAndWait(`shell:pm install -r ${shellQuote(APK_TMP)}`)
      // 3. 清理临时文件
      await adb.createSocketAndWait(`shell:rm -f ${shellQuote(APK_TMP)}`).catch(() => {})
      return output
    },
  }
}

export const FILE_PUSH_DIR = PUSH_DIR
