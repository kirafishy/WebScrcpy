import { useEffect, useRef, useState } from 'react'
import {
  KEYMAP_DEFAULT_RADIUS,
  KEYMAP_DEFAULT_SENSITIVITY,
  type KeymapControl,
  type KeymapControlType,
  type KeymapScheme,
} from '../keymap/types'
import { KEYMAP_PRESETS } from '../keymap/presets'

interface KeymapEditorProps {
  scheme: KeymapScheme
  onChange: (scheme: KeymapScheme) => void
}

let idCounter = 0
function nextId(): string {
  idCounter += 1
  return `k${idCounter}`
}

function makeControl(type: KeymapControlType): KeymapControl {
  const base = { id: nextId(), x: 0.5, y: 0.5 }
  if (type === 'joystick') {
    return {
      ...base,
      type,
      key: '',
      keys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' },
      radius: KEYMAP_DEFAULT_RADIUS,
    }
  }
  if (type === 'fps') {
    return { ...base, type, key: '', sensitivity: KEYMAP_DEFAULT_SENSITIVITY }
  }
  return { ...base, type: 'tap', key: 'KeyE' }
}

function controlSummary(c: KeymapControl): string {
  if (c.type === 'joystick' && c.keys) {
    return `摇杆 ${c.keys.up}/${c.keys.left}/${c.keys.down}/${c.keys.right}`
  }
  if (c.type === 'fps') return `FPS 视角 灵敏度 ${c.sensitivity ?? KEYMAP_DEFAULT_SENSITIVITY}`
  return `点击 ${c.key}`
}

export function KeymapEditor({ scheme, onChange }: KeymapEditorProps) {
  const [json, setJson] = useState('')
  const [recordingId, setRecordingId] = useState<string | null>(null)
  // 用 ref 持有最新 scheme，避免 useEffect 闭包捕获旧值
  const schemeRef = useRef(scheme)
  schemeRef.current = scheme
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    if (!recordingId) return
    function onKey(e: KeyboardEvent) {
      e.preventDefault()
      if (e.code === 'Escape') { setRecordingId(null); return }
      const id = recordingId
      onChangeRef.current({
        ...schemeRef.current,
        controls: schemeRef.current.controls.map((c) => (c.id === id ? { ...c, key: e.code } : c)),
      })
      setRecordingId(null)
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [recordingId])

  function add(type: KeymapControlType) {
    onChange({ ...scheme, controls: [...scheme.controls, makeControl(type)] })
  }

  function remove(id: string) {
    onChange({ ...scheme, controls: scheme.controls.filter((c) => c.id !== id) })
  }

  function exportJson() {
    setJson(JSON.stringify(scheme, null, 2))
  }

  function importJson() {
    try {
      const parsed = JSON.parse(json) as KeymapScheme
      if (parsed && Array.isArray(parsed.controls)) onChange(parsed)
    } catch {
      // 忽略非法 JSON
    }
  }

  return (
    <div className="keymap-editor">
      <section className="keymap-editor-section keymap-editor-section--settings" aria-label="映射模式设置">
        <div className="keymap-editor-section-head">
          <h4>模式与预设</h4>
          <p>切换 FPS 视角模式，或直接载入常用模板作为起点。</p>
        </div>
        <label className="setting-toggle">
          <input
            type="checkbox"
            checked={scheme.fpsMode ?? false}
            onChange={(e) => onChange({ ...scheme, fpsMode: e.target.checked })}
          />
          FPS 模式（锁定鼠标，用于视角旋转）
        </label>

        <div className="keymap-editor-presets">
          <select
            aria-label="加载预设模板"
            defaultValue=""
            onChange={(e) => {
              const preset = KEYMAP_PRESETS.find((p) => p.id === e.target.value)
              if (preset) onChange({ ...preset, id: scheme.id, name: scheme.name })
              e.target.value = ''
            }}
          >
            <option value="" disabled>加载预设模板…</option>
            {KEYMAP_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="keymap-editor-section keymap-editor-section--actions" aria-label="快速添加控件">
        <div className="keymap-editor-section-head">
          <h4>快速添加</h4>
          <p>按操作类型创建控件，再到画面上拖动标记定位。</p>
        </div>
        <div className="keymap-editor-add">
          <button type="button" onClick={() => add('tap')}>
            添加点击
          </button>
          <button type="button" onClick={() => add('joystick')}>
            添加摇杆
          </button>
          <button type="button" onClick={() => add('fps')}>
            添加 FPS
          </button>
          <button type="button" className="keymap-clear-btn" onClick={() => onChange({ ...scheme, controls: [] })}>
            清空
          </button>
        </div>
      </section>

      <section className="keymap-editor-section keymap-editor-section--list" aria-label="已绑定控件">
        <div className="keymap-editor-section-head">
          <h4>已绑定控件</h4>
          <p>{scheme.controls.length ? `当前共 ${scheme.controls.length} 个控件` : '还没有控件，先添加一个开始编辑。'}</p>
        </div>
        <ul className="keymap-editor-list">
          {scheme.controls.map((c) => (
            <li key={c.id} className="keymap-editor-item">
              <div className="keymap-editor-item-copy">
                <strong>{controlSummary(c)}</strong>
                <span className="keymap-editor-item-id">#{c.id}</span>
              </div>
              {c.type === 'tap' && (
                <button
                  type="button"
                  className={`hotkey-btn${recordingId === c.id ? ' hotkey-btn--recording' : ''}`}
                  onClick={() => setRecordingId(c.id)}
                >
                  {recordingId === c.id ? '按下按键…' : (c.key.replace(/^Key/, '').replace(/^Digit/, '') || '未设置')}
                </button>
              )}
              <button type="button" className="keymap-editor-delete-btn" onClick={() => remove(c.id)} aria-label={`删除 ${c.id}`}>
                删除
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="keymap-editor-section keymap-editor-section--json" aria-label="JSON 导入导出">
        <div className="keymap-editor-section-head">
          <h4>JSON 导入导出</h4>
          <p>适合备份、共享方案或直接进行批量微调。</p>
        </div>
        <div className="keymap-editor-json-actions">
          <button type="button" onClick={exportJson}>
            导出 JSON
          </button>
          <button type="button" onClick={importJson}>
            导入 JSON
          </button>
        </div>
        <div className="keymap-editor-json">
          <textarea
            aria-label="JSON"
            value={json}
            onChange={(e) => setJson(e.target.value)}
            rows={6}
          />
        </div>
      </section>
    </div>
  )
}
