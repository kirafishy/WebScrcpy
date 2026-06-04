import { describe, expect, it } from 'vitest'
import { WebCodecsAudioPlayer } from './audio-player'
import type { ScrcpyVideoPacket } from './types'

// jsdom 无 AudioDecoder/AudioContext，测试只验证状态管理与守卫逻辑

describe('WebCodecsAudioPlayer', () => {
  it('初始 isPlaying 为 false', () => {
    const player = new WebCodecsAudioPlayer()
    expect(player.isPlaying()).toBe(false)
  })

  it('无 AudioDecoder 环境 start 不抛错', () => {
    const player = new WebCodecsAudioPlayer()
    expect(() => player.start()).not.toThrow()
  })

  it('start 后（无 WebCodecs）isPlaying 仍为 false', () => {
    const player = new WebCodecsAudioPlayer()
    player.start()
    // jsdom 无 AudioDecoder，应优雅降级为不播放
    expect(player.isPlaying()).toBe(false)
  })

  it('feed configuration packet 标记已配置', () => {
    const player = new WebCodecsAudioPlayer()
    player.start()
    const config: ScrcpyVideoPacket = { type: 'configuration', data: new Uint8Array([1, 2]) }
    player.feed(config)
    expect(player.hasConfiguration()).toBe(true)
  })

  it('未 start 时 feed 不抛错', () => {
    const player = new WebCodecsAudioPlayer()
    const packet: ScrcpyVideoPacket = { type: 'data', data: new Uint8Array([1, 2, 3]) }
    expect(() => player.feed(packet)).not.toThrow()
  })

  it('stop 后 isPlaying 为 false', () => {
    const player = new WebCodecsAudioPlayer()
    player.start()
    player.stop()
    expect(player.isPlaying()).toBe(false)
  })

  it('setMuted 切换静音状态', () => {
    const player = new WebCodecsAudioPlayer()
    player.start()
    player.setMuted(true)
    expect(player.isMuted()).toBe(true)
    player.setMuted(false)
    expect(player.isMuted()).toBe(false)
  })
})
