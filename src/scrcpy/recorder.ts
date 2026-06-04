/**
 * 录屏器：用 canvas.captureStream + MediaRecorder 录制投屏画面（含音频），
 * 停止后返回 webm Blob。
 *
 * jsdom 无 MediaRecorder/captureStream，start 做 typeof 守卫，优雅降级。
 */
export class ScreenRecorder {
  private _recorder: MediaRecorder | null = null
  private _chunks: Blob[] = []
  private _recording = false

  start(canvas: HTMLCanvasElement, audioStream?: MediaStream): void {
    if (
      typeof MediaRecorder === 'undefined' ||
      typeof canvas.captureStream !== 'function'
    ) {
      // 非浏览器环境或不支持：降级为不录制
      return
    }

    const stream = canvas.captureStream(30)
    // 合并音轨
    if (audioStream) {
      for (const track of audioStream.getAudioTracks()) {
        stream.addTrack(track)
      }
    }

    const mimeType = pickMimeType()
    this._recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    this._chunks = []
    this._recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this._chunks.push(e.data)
    }
    this._recorder.start()
    this._recording = true
  }

  async stop(): Promise<Blob | null> {
    const recorder = this._recorder
    if (!recorder || !this._recording) return null

    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(this._chunks, { type: recorder.mimeType || 'video/webm' }))
      }
      recorder.stop()
    })

    this._recording = false
    this._recorder = null
    this._chunks = []
    return blob
  }

  isRecording(): boolean {
    return this._recording
  }
}

function pickMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return null
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type
  }
  return null
}
