import type { ScrcpyVideoPacket } from './types'

// scrcpy Opus 输出固定为 48kHz 立体声
const SAMPLE_RATE = 48000
const CHANNELS = 2

/**
 * 基于 WebCodecs AudioDecoder + Web Audio API 的音频播放器。
 *
 * 官方 @yume-chan/scrcpy-decoder-webcodecs 不含音频解码器，故自研：
 * scrcpy 音频流结构与视频相同（configuration + data packet）。
 * configuration packet 触发 AudioDecoder.configure，
 * data packet → EncodedAudioChunk → decode → AudioData → 排入 AudioContext 播放。
 *
 * jsdom 无 AudioDecoder/AudioContext，start 时做 typeof 守卫，优雅降级。
 */
export class WebCodecsAudioPlayer {
  private _ctx: AudioContext | null = null
  private _gain: GainNode | null = null
  private _mediaDest: MediaStreamAudioDestinationNode | null = null
  private _decoder: AudioDecoder | null = null
  private _playing = false
  private _muted = false
  private _hasConfiguration = false
  private _nextStartTime = 0

  start(): void {
    if (typeof AudioDecoder === 'undefined' || typeof AudioContext === 'undefined') {
      // 非浏览器环境（测试）或不支持 WebCodecs 音频：降级为不播放
      return
    }

    this._ctx = new AudioContext({ sampleRate: SAMPLE_RATE })
    this._gain = this._ctx.createGain()
    this._gain.gain.value = this._muted ? 0 : 1
    this._gain.connect(this._ctx.destination)
    // 引出 MediaStream 供录屏混入音轨（录制始终为原始音频，不受静音影响）
    if (typeof this._ctx.createMediaStreamDestination === 'function') {
      this._mediaDest = this._ctx.createMediaStreamDestination()
      this._gain.connect(this._mediaDest)
    }

    this._decoder = new AudioDecoder({
      output: (data) => this.renderAudio(data),
      error: (e) => console.error('[audio-player] 解码错误', e),
    })

    this._playing = true
    this._nextStartTime = 0
  }

  stop(): void {
    if (this._decoder) {
      try {
        this._decoder.close()
      } catch {
        // 忽略
      }
      this._decoder = null
    }
    if (this._ctx) {
      this._ctx.close().catch(() => {})
      this._ctx = null
    }
    this._gain = null
    this._mediaDest = null
    this._playing = false
    this._hasConfiguration = false
    this._nextStartTime = 0
  }

  /** 返回音频 MediaStream（供录屏混入音轨），不可用时返回 null */
  getMediaStream(): MediaStream | null {
    return this._mediaDest?.stream ?? null
  }

  isPlaying(): boolean {
    return this._playing
  }

  hasConfiguration(): boolean {
    return this._hasConfiguration
  }

  isMuted(): boolean {
    return this._muted
  }

  setMuted(muted: boolean): void {
    this._muted = muted
    if (this._gain) {
      this._gain.gain.value = muted ? 0 : 1
    }
    // 满足浏览器自动播放策略：取消静音时 resume
    if (!muted && this._ctx && this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {})
    }
  }

  feed(packet: ScrcpyVideoPacket): void {
    if (packet.type === 'configuration') {
      this._hasConfiguration = true
      this.configureDecoder(packet.data)
      return
    }

    if (!this._decoder || this._decoder.state !== 'configured') return

    try {
      const chunk = new EncodedAudioChunk({
        type: 'key',
        timestamp: Number(packet.pts ?? 0),
        data: packet.data,
      })
      this._decoder.decode(chunk)
    } catch (error) {
      console.error('[audio-player] 解码 chunk 失败', error)
    }
  }

  private configureDecoder(_configData: Uint8Array): void {
    if (!this._decoder) return
    try {
      this._decoder.configure({
        codec: 'opus',
        sampleRate: SAMPLE_RATE,
        numberOfChannels: CHANNELS,
      })
    } catch (error) {
      console.error('[audio-player] 配置解码器失败', error)
    }
  }

  private renderAudio(data: AudioData): void {
    if (!this._ctx || !this._gain) {
      data.close()
      return
    }

    try {
      const frames = data.numberOfFrames
      const channels = data.numberOfChannels
      const buffer = this._ctx.createBuffer(channels, frames, data.sampleRate)

      for (let ch = 0; ch < channels; ch++) {
        const channelData = new Float32Array(frames)
        data.copyTo(channelData, { planeIndex: ch, format: 'f32-planar' })
        buffer.copyToChannel(channelData, ch)
      }

      const source = this._ctx.createBufferSource()
      source.buffer = buffer
      source.connect(this._gain)

      // 排队播放，避免 gap/重叠
      const now = this._ctx.currentTime
      const startAt = Math.max(now, this._nextStartTime)
      source.start(startAt)
      this._nextStartTime = startAt + buffer.duration
    } catch (error) {
      console.error('[audio-player] 渲染音频失败', error)
    } finally {
      data.close()
    }
  }
}
