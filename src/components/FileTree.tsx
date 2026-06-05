import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FolderUp, RefreshCw, Upload, PackagePlus, Eye, EyeOff,
  Download, Trash2, Copy, Folder, File, FileText, Film, Image, Package,
} from 'lucide-react'
import type { FileEntry, FileService } from '../files/file-service'
import { showToast } from './Toast'

interface FileTreeProps { service: FileService; rootPath: string }

function formatTime(mtime: number) {
  if (!mtime) return ''
  const d = new Date(mtime * 1000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function FileTypeIcon({ name, isDirectory }: { name: string; isDirectory: boolean }) {
  let Icon = File
  let cls = 'ft-icon--file'
  if (isDirectory) {
    Icon = Folder
    cls = 'ft-icon--dir'
  }
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
  if (!isDirectory && ext === '.apk') {
    Icon = Package
    cls = 'ft-icon--apk'
  } else if (!isDirectory && ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp'].includes(ext)) {
    Icon = Image
    cls = 'ft-icon--img'
  } else if (!isDirectory && ['.mp4', '.mkv', '.avi', '.mov', '.webm'].includes(ext)) {
    Icon = Film
    cls = 'ft-icon--video'
  } else if (!isDirectory && ['.txt', '.md', '.log', '.json', '.xml'].includes(ext)) {
    Icon = FileText
    cls = 'ft-icon--text'
  }

  return (
    <span className={`ft-icon ${cls}`} aria-hidden="true">
      <Icon size={16} />
    </span>
  )
}

export function FileTree({ service, rootPath }: FileTreeProps) {
  const [path, setPath] = useState(rootPath)
  const [entries, setEntries] = useState<FileEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showHidden, setShowHidden] = useState(false)
  const uploadRef = useRef<HTMLInputElement>(null)
  const apkRef = useRef<HTMLInputElement>(null)

  const visibleEntries = showHidden ? entries : entries.filter((e) => !e.name.startsWith('.'))

  const load = useCallback(async (target: string) => {
    setLoading(true); setError(null)
    try { setEntries(await service.list(target)) }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); setEntries([]) }
    finally { setLoading(false) }
  }, [service])

  useEffect(() => { void load(path) }, [path, load])

  function goUp() {
    if (path === rootPath || path === '/') return
    const trimmed = path.replace(/\/$/, '')
    const parent = trimmed.slice(0, trimmed.lastIndexOf('/')) || '/'
    setPath(parent.endsWith('/') ? parent : `${parent}/`)
  }

  async function download(entry: FileEntry) {
    try {
      showToast(`↓ 下载中 ${entry.name}…`, 60000)
      const blob = await service.pull(entry.path)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = entry.name; a.click()
      URL.revokeObjectURL(url)
      showToast(`↓ ${entry.name} 下载完成`)
    } catch (e) { setError(`下载失败：${e instanceof Error ? e.message : String(e)}`) }
  }

  async function remove(entry: FileEntry) {
    if (!window.confirm(`确定删除 ${entry.name}？此操作不可恢复。`)) return
    try { await service.remove(entry.path); await load(path) }
    catch (e) { setError(`删除失败：${e instanceof Error ? e.message : String(e)}`) }
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return
    try {
      showToast(`↑ 上传中 ${file.name}…`, 60000)
      await service.push(`${path.replace(/\/$/, '')}/${file.name}`, file)
      await load(path); showToast(`↑ ${file.name} 上传完成`)
    } catch (err) { setError(`上传失败：${err instanceof Error ? err.message : String(err)}`) }
  }

  async function onInstallApk(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return
    try { const result = await service.install(file); window.alert(`APK 安装结果：${result}`) }
    catch (err) { setError(`安装失败：${err instanceof Error ? err.message : String(err)}`) }
  }

  return (
    <div className="file-tree">
      <div className="file-tree-toolbar">
        <button type="button" onClick={goUp} aria-label="上级目录" title="上级目录" disabled={path === rootPath}>
          <FolderUp size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => load(path)} aria-label="刷新" title="刷新">
          <RefreshCw size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => uploadRef.current?.click()} aria-label="上传文件" title="上传文件">
          <Upload size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => apkRef.current?.click()} aria-label="安装 APK" title="安装 APK">
          <PackagePlus size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => setShowHidden((v) => !v)}
          aria-label={showHidden ? '隐藏隐藏文件' : '显示隐藏文件'}
          title={showHidden ? '隐藏隐藏文件' : '显示隐藏文件'}
          aria-pressed={showHidden}>
          {showHidden ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
        <input ref={uploadRef} type="file" hidden onChange={onUpload} />
        <input ref={apkRef} type="file" accept=".apk" hidden onChange={onInstallApk} />
      </div>

      <div className="file-tree-path-row">
        <span className="file-tree-path" title={path}>{path}</span>
        <button type="button" className="file-tree-copy-btn" aria-label="复制路径"
          onClick={() => navigator.clipboard?.writeText(path)}>
          <Copy size={13} aria-hidden="true" />
        </button>
      </div>

      {error && <p className="file-tree-error" role="alert">{error}</p>}
      {loading && <p className="file-tree-loading">加载中...</p>}

      <ul className="file-tree-list">
        {visibleEntries.map((entry) => (
          <li key={entry.path} className="file-tree-item">
            {entry.isDirectory ? (
              <button type="button" className="file-tree-name" onClick={() => setPath(entry.path)}>
                <FileTypeIcon name={entry.name} isDirectory={true} />
                <span className="file-tree-item-copy">
                  <span className="file-tree-item-name">{entry.name}</span>
                  {entry.mtime > 0 && (
                    <span className="file-tree-time">{formatTime(entry.mtime)}</span>
                  )}
                </span>
              </button>
            ) : (
              <span className="file-tree-name">
                <FileTypeIcon name={entry.name} isDirectory={false} />
                <span className="file-tree-item-copy">
                  <span className="file-tree-item-name">{entry.name}</span>
                  {entry.mtime > 0 && (
                    <span className="file-tree-time">{formatTime(entry.mtime)}</span>
                  )}
                </span>
              </span>
            )}
            <span className="file-tree-actions">
              {!entry.isDirectory && (
                <button type="button" className="file-tree-action-btn file-tree-action-btn--dl"
                  onClick={() => download(entry)} aria-label={`下载 ${entry.name}`} title={`下载 ${entry.name}`}>
                  <Download size={14} aria-hidden="true" />
                </button>
              )}
              <button type="button" className="file-tree-action-btn file-tree-action-btn--del"
                onClick={() => remove(entry)} aria-label={`删除 ${entry.name}`} title={`删除 ${entry.name}`}>
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
