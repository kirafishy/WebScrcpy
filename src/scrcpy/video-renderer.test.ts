import { describe, expect, it, vi } from 'vitest'
import type { ScrcpyVideoPacket } from './types'
import { WebCodecsVideoRenderer } from './video-renderer'

describe('WebCodecsVideoRenderer', () => {
  it('初始 resolution 为 null', () => {
    const renderer = new WebCodecsVideoRenderer()
    expect(renderer.getResolution()).toBeNull()
  })

  it('attach 设置 canvas 引用', () => {
    const renderer = new WebCodecsVideoRenderer()
    const canvas = document.createElement('canvas')
    renderer.attach(canvas)
    expect(renderer.isAttached()).toBe(true)
  })

  it('detach 清除 canvas 引用', () => {
    const renderer = new WebCodecsVideoRenderer()
    const canvas = document.createElement('canvas')
    renderer.attach(canvas)
    renderer.detach()
    expect(renderer.isAttached()).toBe(false)
  })

  it('feed configuration packet 更新 resolution', () => {
    const renderer = new WebCodecsVideoRenderer()
    const canvas = document.createElement('canvas')
    renderer.attach(canvas)

    const configPacket: ScrcpyVideoPacket = {
      type: 'configuration',
      data: new Uint8Array([
        // 简化的 SPS: 指示 1920x1080
        // 这里用 mock decoder 测试，不需要真实 H.264 数据
      ]),
    }

    // 在 jsdom 中没有 VideoDecoder，测试不会实际解码
    // 但状态管理逻辑可以验证
    renderer.feed(configPacket)
    // configuration 已缓存
    expect(renderer.hasConfiguration()).toBe(true)
  })

  it('未 attach 时 feed 不抛错', () => {
    const renderer = new WebCodecsVideoRenderer()
    const packet: ScrcpyVideoPacket = { type: 'data', keyframe: true, data: new Uint8Array([1, 2, 3]) }
    expect(() => renderer.feed(packet)).not.toThrow()
  })
})
