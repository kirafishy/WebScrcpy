import type { Adb } from '@yume-chan/adb'
import { AdbScrcpyService } from './adb-scrcpy-service'
import type { ScrcpyClientResult } from './adb-scrcpy-service'
import { ControlBridge } from './control-bridge'
import { WebCodecsVideoRenderer } from './video-renderer'
import { WebCodecsAudioPlayer } from './audio-player'
import { startScrcpyReal } from './start-scrcpy-real'
import type { ScrcpyStartOptions, ScrcpyState } from './types'

type FetchBinary = () => Promise<ReadableStream<Uint8Array>>
type StartScrcpy = (adb: Adb, binary: ReadableStream<Uint8Array>, options: Required<ScrcpyStartOptions>) => Promise<ScrcpyClientResult>

export class ScrcpySession {
  private _service: AdbScrcpyService
  private _renderer = new WebCodecsVideoRenderer()
  private _audioPlayer = new WebCodecsAudioPlayer()
  private _bridge: ControlBridge | null = null
  private _canvas: HTMLCanvasElement | null = null
  private _stateCallbacks: Array<(state: ScrcpyState) => void> = []
  private _consuming = false

  get state(): ScrcpyState {
    return this._service.state
  }

  constructor(adb: Adb, fetchBinary?: FetchBinary, startScrcpy?: StartScrcpy) {
    this._service = new AdbScrcpyService(adb, fetchBinary, startScrcpy ?? startScrcpyReal)
    this._service.onStateChange((s) => {
      this._stateCallbacks.forEach((cb) => cb(s))
    })
  }

  async start(canvas: HTMLCanvasElement, options?: ScrcpyStartOptions): Promise<void> {
    this._canvas = canvas
    // 解码出真实分辨率后同步给 control bridge，保证触控坐标正确
    this._renderer.onResolutionChange((width, height) => {
      this._bridge?.setDeviceSize(width, height)
    })
    this._renderer.attach(canvas)
    await this._service.start(options)
    this.consumeVideoStream()
    this.consumeAudioStream()
    this.attachControlBridge(canvas)
  }

  async stop(): Promise<void> {
    this._consuming = false
    if (this._bridge) {
      this._bridge.detach()
      this._bridge = null
    }
    this._audioPlayer.stop()
    this._renderer.detach()
    this._canvas = null
    await this._service.stop()
  }

  onStateChange(callback: (state: ScrcpyState) => void): void {
    this._stateCallbacks.push(callback)
  }

  hasConfiguration(): boolean {
    return this._renderer.hasConfiguration()
  }

  isControlBridgeAttached(): boolean {
    return this._bridge?.isAttached() ?? false
  }

  // ===== 工具栏操作 =====

  /** 按一次硬件键（down + up），用于 Home/Back/AppSwitch/Power/Volume */
  pressKey(keycode: number): void {
    const controller = this._service.getController()
    if (!controller) return
    controller.injectKeycode('down', keycode, 0)
    controller.injectKeycode('up', keycode, 0)
  }

  /** 打开/关闭屏幕（息屏省电，投屏继续） */
  setScreenPower(on: boolean): void {
    this._service.getController()?.setScreenPower(on)
  }

  /** 打开屏幕：唤醒 + 请求关键帧（修复锁屏黑屏） */
  wakeAndResetVideo(): void {
    const controller = this._service.getController()
    if (!controller) return
    controller.backOrScreenOn()
    controller.resetVideo()
  }

  /** 截取当前投屏画面为 PNG 并下载 */
  captureScreenshot(): void {
    const canvas = this._canvas
    if (!canvas || typeof canvas.toBlob !== 'function') return
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `webscrcpy-${Date.now()}.png`
      a.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }

  isAudioPlaying(): boolean {
    return this._audioPlayer.isPlaying()
  }

  setMuted(muted: boolean): void {
    this._audioPlayer.setMuted(muted)
  }

  isMuted(): boolean {
    return this._audioPlayer.isMuted()
  }

  private consumeVideoStream(): void {
    const stream = this._service.getVideoStream()
    if (!stream) return

    this._consuming = true
    const consume = async () => {
      for await (const packet of stream) {
        if (!this._consuming) break
        this._renderer.feed(packet)
      }
    }
    consume().catch(() => {})
  }

  private consumeAudioStream(): void {
    const stream = this._service.getAudioStream()
    if (!stream) return

    this._audioPlayer.start()
    const consume = async () => {
      for await (const packet of stream) {
        if (!this._consuming) break
        this._audioPlayer.feed(packet)
      }
    }
    consume().catch(() => {})
  }

  private attachControlBridge(canvas: HTMLCanvasElement): void {
    const controller = this._service.getController()
    if (!controller) return

    // 使用默认设备尺寸，后续视频帧会更新
    const resolution = this._renderer.getResolution()
    const width = resolution?.width ?? 1080
    const height = resolution?.height ?? 1920

    this._bridge = new ControlBridge(controller, width, height)
    this._bridge.attach(canvas)
  }
}
