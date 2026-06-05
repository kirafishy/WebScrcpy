import { useCallback, useEffect, useRef, useState } from 'react'
import { Folder, File as FileIcon, Download, Trash2, RefreshCw, Upload, PackagePlus, ArrowUp, Eye, EyeOff } from 'lucide-react'
import type { FileEntry, FileService } from '../files/file-service'

interface FileTreeProps {
  service: FileService
  rootPath: string
}

type ProgressItem = { name: string; loaded: number; total: number }

export function FileTree({ service, rootPath }: FileTreeProps) {
  const [path, setPath] = useState(rootPath)
  const [entries, setEntries] = useState<FileEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showHidden, setShowHidden] = useState(false)
  const [transfers, setTransfers] = useState<Map<string, ProgressItem>>(new Map())
  const uploadRef = useRef<HTMLInputElement>(null)
  const apkRef = useRef<HTMLInputElement>(null)

  function setProgress(key: string, item: ProgressItem) {
    setTransfers((prev) => new Map(prev).set(key, item))
  }
  function clearProgress(key: string) {
    setTransfers((prev) => { const m = new Map(prev); m.delete(key); return m })
  }

  const visibleEntries = showHidden ? entries : entries.filter((e) => !e.name.startsWith('.'))

  const load = useCallback(
    async (target: string) => {
      setLoading(true)
      setError(null)
      try {
        setEntries(await service.list(target))
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
        setEntries([])
      } finally {
        setLoading(false)
      }
    },
    [service],
  )

  useEffect(() => {
    void load(path)
  }, [path, load])

  function openDir(entry: FileEntry) {
    setPath(entry.path)
  }

  function goUp() {
    if (path === rootPath || path === '/') return
    const trimmed = path.replace(/\/$/, '')
    const parent = trimmed.slice(0, trimmed.lastIndexOf('/')) || '/'
    setPath(parent.endsWith('/') ? parent : `${parent}/`)
  }

  async function download(entry: FileEntry) {
    const key = `dl:${entry.name}`
    try {
      setProgress(key, { name: entry.name, loaded: 0, total: 0 })
      const blob = await service.pull(entry.path, (loaded, total) => {
        setProgress(key, { name: entry.name, loaded, total })
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = entry.name
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(`下载失败：${e instanceof Error ? e.message : String(e)}`)
    } finally {
      clearProgress(key)
    }
  }

  async function remove(entry: FileEntry) {
    if (!window.confirm(`确定删除 ${entry.name}？此操作不可恢复。`)) return
    try {
      await service.remove(entry.path)
      await load(path)
    } catch (e) {
      setError(`删除失败：${e instanceof Error ? e.message : String(e)}`)
    }
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const key = `ul:${file.name}`
    try {
      const target = `${path.replace(/\/$/, '')}/${file.name}`
      setProgress(key, { name: file.name, loaded: 0, total: file.size })
      await service.push(target, file, (loaded, total) => {
        setProgress(key, { name: file.name, loaded, total })
      })
      await load(path)
    } catch (err) {
      setError(`上传失败：${err instanceof Error ? err.message : String(err)}`)
    } finally {
      clearProgress(key)
    }
  }

  async function onInstallApk(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const result = await service.install(file)
      window.alert(`APK 安装结果：${result}`)
    } catch (err) {
      setError(`安装失败：${err instanceof Error ? err.message : String(err)}`)
    }
  }

  return (
    <div className="file-tree">
      <div className="file-tree-toolbar">
        <button type="button" onClick={goUp} aria-label="上级目录" disabled={path === rootPath}>
          <ArrowUp size={15} aria-hidden="true" /> 上级
        </button>
        <button type="button" onClick={() => load(path)} aria-label="刷新">
          <RefreshCw size={15} aria-hidden="true" /> 刷新
        </button>
        <button type="button" onClick={() => uploadRef.current?.click()} aria-label="上传文件">
          <Upload size={15} aria-hidden="true" /> 上传
        </button>
        <button type="button" onClick={() => apkRef.current?.click()} aria-label="安装 APK">
          <PackagePlus size={15} aria-hidden="true" /> 装 APK
        </button>
        <button
          type="button"
          onClick={() => setShowHidden((v) => !v)}
          aria-label={showHidden ? '隐藏隐藏文件' : '显示隐藏文件'}
          aria-pressed={showHidden}
        >
          {showHidden ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          {showHidden ? '隐藏' : '显示'}隐藏文件
        </button>
        <input ref={uploadRef} type="file" hidden onChange={onUpload} />
        <input ref={apkRef} type="file" accept=".apk" hidden onChange={onInstallApk} />
      </div>

      <div className="file-tree-path" title={path}>
        {path}
      </div>

      {error && <p className="file-tree-error" role="alert">{error}</p>}
      {loading && <p className="file-tree-loading">加载中...</p>}

      {transfers.size > 0 && (
        <ul className="file-transfer-progress">
          {[...transfers.entries()].map(([key, t]) => {
            const pct = t.total > 0 ? Math.round((t.loaded / t.total) * 100) : null
            const dir = key.startsWith('dl:') ? '↓' : '↑'
            return (
              <li key={key}>
                {dir} {t.name}
                {pct !== null ? (
                  <><progress value={t.loaded} max={t.total} /> {pct}%</>
                ) : (
                  <><progress /> {Math.round(t.loaded / 1024)} KB</>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <ul className="file-tree-list">
        {visibleEntries.map((entry) => (
          <li key={entry.path} className="file-tree-item">
            {entry.isDirectory ? (
              <button type="button" className="file-tree-name" onClick={() => openDir(entry)}>
                <Folder size={16} aria-hidden="true" /> {entry.name}
              </button>
            ) : (
              <span className="file-tree-name">
                <FileIcon size={16} aria-hidden="true" /> {entry.name}
              </span>
            )}
            <span className="file-tree-actions">
              {!entry.isDirectory && (
                <button type="button" onClick={() => download(entry)} aria-label={`下载 ${entry.name}`}>
                  <Download size={14} aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => remove(entry)} aria-label={`删除 ${entry.name}`}>
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
