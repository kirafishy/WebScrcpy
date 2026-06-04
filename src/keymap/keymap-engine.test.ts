import { describe, expect, it, vi } from 'vitest'
import { KeymapEngine } from './keymap-engine'
import type { KeymapScheme, TouchSink } from './types'

function createSink() {
  const calls: Array<{ action: string; x: number; y: number; pointerId: number }> = []
  const sink: TouchSink = {
    touch: vi.fn((action, x, y, pointerId) => {
      calls.push({ action, x, y, pointerId })
    }),
  }
  return { sink, calls }
}

describe('KeymapEngine', () => {
  describe('tap 控件', () => {
    const scheme: KeymapScheme = {
      id: 's1',
      name: '测试',
      controls: [{ id: 'c1', type: 'tap', key: 'KeyE', x: 0.5, y: 0.8 }],
    }

    it('keydown 注入 down 在控件坐标', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      const consumed = engine.handleKeyDown('KeyE')
      expect(consumed).toBe(true)
      expect(calls[0]).toMatchObject({ action: 'down', x: 0.5, y: 0.8 })
    })

    it('keyup 注入 up', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      engine.handleKeyDown('KeyE')
      engine.handleKeyUp('KeyE')
      expect(calls[calls.length - 1]).toMatchObject({ action: 'up', x: 0.5, y: 0.8 })
    })

    it('重复 keydown 不重复注入 down', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      engine.handleKeyDown('KeyE')
      engine.handleKeyDown('KeyE')
      expect(calls.filter((c) => c.action === 'down').length).toBe(1)
    })

    it('未映射的键返回 false', () => {
      const { sink } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      expect(engine.handleKeyDown('KeyZ')).toBe(false)
    })

    it('每个 tap 控件分配独立 pointerId', () => {
      const multi: KeymapScheme = {
        id: 's',
        name: 'm',
        controls: [
          { id: 'a', type: 'tap', key: 'KeyA', x: 0.2, y: 0.2 },
          { id: 'b', type: 'tap', key: 'KeyB', x: 0.4, y: 0.4 },
        ],
      }
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(multi, sink)
      engine.handleKeyDown('KeyA')
      engine.handleKeyDown('KeyB')
      expect(calls[0].pointerId).not.toBe(calls[1].pointerId)
    })
  })

  describe('joystick 控件', () => {
    const scheme: KeymapScheme = {
      id: 's',
      name: 'j',
      controls: [
        {
          id: 'j1',
          type: 'joystick',
          key: '',
          x: 0.3,
          y: 0.7,
          keys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' },
          radius: 0.1,
        },
      ],
    }

    it('方向键按下从中心 down 再向偏移 move', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      const consumed = engine.handleKeyDown('KeyW')
      expect(consumed).toBe(true)
      // 第一次：中心 down
      expect(calls[0]).toMatchObject({ action: 'down', x: 0.3, y: 0.7 })
      // 然后向上 move（y 减小）
      const move = calls.find((c) => c.action === 'move')
      expect(move).toBeDefined()
      expect(move!.y).toBeLessThan(0.7)
    })

    it('全部方向键松开后回中并 up', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      engine.handleKeyDown('KeyW')
      engine.handleKeyUp('KeyW')
      expect(calls[calls.length - 1]).toMatchObject({ action: 'up' })
    })

    it('左右组合矢量在半径内', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      engine.handleKeyDown('KeyW')
      engine.handleKeyDown('KeyD')
      const last = calls[calls.length - 1]
      const dist = Math.hypot(last.x - 0.3, last.y - 0.7)
      expect(dist).toBeLessThanOrEqual(0.1 + 1e-6)
    })
  })

  describe('fps 控件', () => {
    const scheme: KeymapScheme = {
      id: 's',
      name: 'f',
      controls: [{ id: 'f1', type: 'fps', key: '', x: 0.5, y: 0.5, sensitivity: 1 }],
    }

    it('mousemove 从中心注入 down + move', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      engine.handleMouseMove(10, 0)
      expect(calls.some((c) => c.action === 'down')).toBe(true)
      expect(calls.some((c) => c.action === 'move')).toBe(true)
    })

    it('reset 抬起所有活动指针', () => {
      const { sink, calls } = createSink()
      const engine = new KeymapEngine(scheme, sink)
      engine.handleMouseMove(10, 0)
      engine.reset()
      expect(calls[calls.length - 1]).toMatchObject({ action: 'up' })
    })
  })
})
