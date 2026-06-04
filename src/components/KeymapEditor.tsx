import { useState } from 'react'
import {
  KEYMAP_DEFAULT_RADIUS,
  KEYMAP_DEFAULT_SENSITIVITY,
  type KeymapControl,
  type KeymapControlType,
  type KeymapScheme,
} from '../keymap/types'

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

  function add(type: KeymapControlType) {
    onChange({ ...scheme, controls: [...scheme.controls, makeControl(type)] })
  }

  function remove(id: string) {
    onChange({ ...scheme, controls: scheme.controls.filter((c) => c.id !== id) })
  }

  function updateKey(id: string, key: string) {
    onChange({
      ...scheme,
      controls: scheme.controls.map((c) => (c.id === id ? { ...c, key } : c)),
    })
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
      <label className="setting-toggle">
        <input
          type="checkbox"
          checked={scheme.fpsMode ?? false}
          onChange={(e) => onChange({ ...scheme, fpsMode: e.target.checked })}
        />
        FPS 模式（锁定鼠标，用于视角旋转）
      </label>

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
      </div>

      <ul className="keymap-editor-list">
        {scheme.controls.map((c) => (
          <li key={c.id} className="keymap-editor-item">
            <span>{controlSummary(c)}</span>
            {c.type === 'tap' && (
              <input
                aria-label={`按键 ${c.id}`}
                value={c.key}
                onChange={(e) => updateKey(c.id, e.target.value)}
              />
            )}
            <button type="button" onClick={() => remove(c.id)} aria-label={`删除 ${c.id}`}>
              删除
            </button>
          </li>
        ))}
      </ul>

      <div className="keymap-editor-json">
        <button type="button" onClick={exportJson}>
          导出 JSON
        </button>
        <button type="button" onClick={importJson}>
          导入 JSON
        </button>
        <textarea
          aria-label="JSON"
          value={json}
          onChange={(e) => setJson(e.target.value)}
          rows={6}
        />
      </div>
    </div>
  )
}
