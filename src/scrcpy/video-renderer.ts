import { ScrcpyVideoCodecId } from '@yume-chan/scrcpy'
import {
  BitmapVideoFrameRenderer,
  WebCodecsVideoDecoder,
} from '@yume-chan/scrcpy-decoder-webcodecs'
import type { WritableStreamDefaultWriter } from '@yume-chan/stream-extra'
import type { ScrcpyMediaStreamPacket } from '@yume-chan/scrcpy'
import type { ScrcpyVideoPacket, VideoRenderer } from './types'

/**
 * 基于官方 @yume-chan/scrcpy-decoder-webcodecs 的视频渲染器。
 *
 * 官方解码器正确处理 scrcpy 的 Annex-B H.264/H.265 码流、codec 配置与渲染，
 * 不要自己手写 EncodedVideoChunk + VideoDecoder（scrcpy 输出 Annex-B，
 * 与 avcC description 模式冲突，会导致解码失败黑屏）。
 */
export class WebCodecsVideoRenderer implements VideoRenderer {
  private _canvas: HTMLCanvasElement | null = null
  private _decoder: WebCodecsVideoDecoder | null = null
  private _writer: WritableStreamDefaultWriter<ScrcpyMediaStreamPacket> | null = null
  private _resolution: { width: number; height: number } | null = null
  private _hasConfiguration = false
  private _onResolutionChange: ((width: number, height: number) => void) | null = null

  onResolutionChange(callback: (width: number, height: number) => void): void {
    this._onResolutionChange = callback
  }

  attach(canvas: HTMLCanvasElement): void {
    this._canvas = canvas

    if (typeof VideoDecoder === 'undefined') {
      // 非浏览器环境（如测试）：仅记录 canvas，不初始化解码器
      return
    }

    const renderer = new BitmapVideoFrameRenderer(canvas)
    this._decoder = new WebCodecsVideoDecoder({
      codec: ScrcpyVideoCodecId.H264,
      renderer,
    })

    this._decoder.sizeChanged(({ width, height }) => {
      this._resolution = { width, height }
      this._onResolutionChange?.(width, height)
    })

    this._writer = this._decoder.writable.getWriter()
  }

  detach(): void {
    if (this._writer) {
      this._writer.close().catch(() => {})
      this._writer = null
    }
    if (this._decoder) {
      try {
        this._decoder.dispose()
      } catch {
        // 忽略 dispose 错误
      }
      this._decoder = null
    }
    this._canvas = null
    this._resolution = null
    this._hasConfiguration = false
  }

  isAttached(): boolean {
    return this._canvas !== null
  }

  hasConfiguration(): boolean {
    return this._hasConfiguration
  }

  getResolution(): { width: number; height: number } | null {
    return this._resolution
  }

  feed(packet: ScrcpyVideoPacket): void {
    if (packet.type === 'configuration') {
      this._hasConfiguration = true
    }

    if (!this._writer) return

    this._writer.write(packet as ScrcpyMediaStreamPacket).catch((error) => {
      console.error('[video-renderer] 写入解码器失败', error)
    })
  }
}
