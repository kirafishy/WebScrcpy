import type { ScrcpyVideoPacket, VideoRenderer } from './types'

export class WebCodecsVideoRenderer implements VideoRenderer {
  private _canvas: HTMLCanvasElement | null = null
  private _ctx: CanvasRenderingContext2D | null = null
  private _decoder: VideoDecoder | null = null
  private _resolution: { width: number; height: number } | null = null
  private _configData: Uint8Array | null = null

  attach(canvas: HTMLCanvasElement): void {
    this._canvas = canvas
    this._ctx = canvas.getContext('2d')
  }

  detach(): void {
    if (this._decoder) {
      try { this._decoder.close() } catch {}
      this._decoder = null
    }
    this._canvas = null
    this._ctx = null
    this._configData = null
    this._resolution = null
  }

  isAttached(): boolean {
    return this._canvas !== null
  }

  hasConfiguration(): boolean {
    return this._configData !== null
  }

  getResolution(): { width: number; height: number } | null {
    return this._resolution
  }

  feed(packet: ScrcpyVideoPacket): void {
    if (packet.type === 'configuration') {
      this._configData = packet.data
      this.initDecoder()
      return
    }

    if (!this._canvas || !this._decoder || !this._configData) return

    try {
      const chunk = new EncodedVideoChunk({
        type: packet.keyframe ? 'key' : 'delta',
        timestamp: Number(packet.pts ?? 0),
        data: packet.data,
      })
      this._decoder.decode(chunk)
    } catch {
      // 解码错误静默处理，避免中断流
    }
  }

  private initDecoder(): void {
    if (!this._canvas || !this._configData) return
    if (typeof VideoDecoder === 'undefined') return

    if (this._decoder) {
      try { this._decoder.close() } catch {}
    }

    this._decoder = new VideoDecoder({
      output: (frame) => this.renderFrame(frame),
      error: () => {},
    })

    this._decoder.configure({
      codec: 'avc1.640034',
      description: this._configData,
    })
  }

  private renderFrame(frame: VideoFrame): void {
    if (!this._canvas || !this._ctx) {
      frame.close()
      return
    }

    const width = frame.displayWidth
    const height = frame.displayHeight

    if (!this._resolution || this._resolution.width !== width || this._resolution.height !== height) {
      this._resolution = { width, height }
      this._canvas.width = width
      this._canvas.height = height
    }

    this._ctx.drawImage(frame, 0, 0)
    frame.close()
  }
}
