import type { KeymapScheme } from './types'

/** 内置按键映射预设模板 */
export const KEYMAP_PRESETS: KeymapScheme[] = [
  {
    id: 'preset-pubg',
    name: 'PUBG / 和平精英',
    fpsMode: true,
    controls: [
      { id: 'p1', type: 'joystick', key: '', x: 0.15, y: 0.75, keys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }, radius: 0.1 },
      { id: 'p2', type: 'fps', key: '', x: 0.65, y: 0.5, sensitivity: 1.2 },
      { id: 'p3', type: 'tap', key: 'Space', x: 0.3, y: 0.85 },
      { id: 'p4', type: 'tap', key: 'KeyF', x: 0.22, y: 0.65 },
      { id: 'p5', type: 'tap', key: 'KeyR', x: 0.85, y: 0.75 },
      { id: 'p6', type: 'tap', key: 'KeyC', x: 0.18, y: 0.78 },
    ],
  },
  {
    id: 'preset-moba',
    name: 'MOBA（王者荣耀）',
    fpsMode: false,
    controls: [
      { id: 'm1', type: 'joystick', key: '', x: 0.13, y: 0.72, keys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }, radius: 0.09 },
      { id: 'm2', type: 'tap', key: 'KeyQ', x: 0.78, y: 0.72 },
      { id: 'm3', type: 'tap', key: 'KeyW', x: 0.85, y: 0.62 },
      { id: 'm4', type: 'tap', key: 'KeyE', x: 0.88, y: 0.5 },
      { id: 'm5', type: 'tap', key: 'KeyR', x: 0.82, y: 0.4 },
      { id: 'm6', type: 'tap', key: 'Space', x: 0.72, y: 0.82 },
    ],
  },
  {
    id: 'preset-fps-basic',
    name: 'FPS 通用',
    fpsMode: true,
    controls: [
      { id: 'f1', type: 'joystick', key: '', x: 0.15, y: 0.72, keys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }, radius: 0.1 },
      { id: 'f2', type: 'fps', key: '', x: 0.6, y: 0.5, sensitivity: 1 },
      { id: 'f3', type: 'tap', key: 'Space', x: 0.28, y: 0.82 },
      { id: 'f4', type: 'tap', key: 'KeyR', x: 0.82, y: 0.72 },
      { id: 'f5', type: 'tap', key: 'KeyF', x: 0.75, y: 0.82 },
    ],
  },
]
