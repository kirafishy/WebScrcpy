import type { Adb } from '@yume-chan/adb'
import { AdbScrcpyService } from './adb-scrcpy-service'
import type { ScrcpyClientResult } from './adb-scrcpy-service'
import { ControlBridge } from './control-bridge'
import { WebCodecsVideoRenderer } from './video-renderer'
import { WebCodecsAudioPlayer } from './audio-player'
import { ScreenRecorder } from './recorder'
import { startScrcpyReal } from './start-scrcpy-real'
import type { ScrcpyStartOptions, ScrcpyState } from './types'

type FetchBinary = () => Promise<ReadableStream<Uint8Array>>
type StartScrcpy = (adb: Adb, binary: ReadableStream<Uint8Array>, options: Required<ScrcpyStartOptions>) => Promise<ScrcpyClientResult>

export class ScrcpySession {
  private _adb: Adb
  private _service: AdbScrcpyService
  private _renderer = new WebCodecsVideoRenderer()
  private _audioPlayer = new WebCodecsAudioPlayer()
  private _recorder = new ScreenRecorder()
  private _bridge: ControlBridge | null = null
  private _canvas: HTMLCanvasElement | null = null
  private _stateCallbacks: Array<(state: ScrcpyState) => void> = []
  private _consuming = false
  private _deviceClipboardCb: ((text: string) => void) | null = null
  private _copyShortcutCb: (() => void) | null = null
  private _pasteShortcutCb: (() => void) | null = null
  private _pasteTextCb: ((text: string) => void) | null = null

  get state(): ScrcpyState {
    return this._service.state
  }

  constructor(adb: Adb, fetchBinary?: FetchBinary, startScrcpy?: StartScrcpy) {
    this._adb = adb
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
    this.consumeClipboardStream()
    this.attachControlBridge(canvas)
  }

  async stop(): Promise<void> {
    this._consuming = false
    if (this._bridge) {
      this._bridge.detach()
      this._bridge = null
    }
    this._audioPlayer.stop()
    this._recorder.stop().catch(() => {})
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

  /** 暴露 controller 供按键映射层注入触控 */
  getController() {
    return this._service.getController()
  }

  /** 当前视频分辨率（解码后），未就绪返回 null */
  getResolution(): { width: number; height: number } | null {
    return this._renderer.getResolution()
  }

  /** 切换按键映射模式：fpsMode=true 时停用常规鼠标控制；非FPS模式保持鼠标可点击 */
  setKeymapMode(on: boolean, fpsMode = false): void {
    if (!this._canvas) return
    if (on) {
      // 仅 FPS 模式需要独占鼠标（Pointer Lock），非 FPS 模式保持 ControlBridge 运行
      if (fpsMode) this._bridge?.detach()
    } else if (this._bridge) {
      this._bridge.attach(this._canvas)
    }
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

  /** 旋转设备屏幕（切换系统旋转方向，对所有 APP 生效） */
  async rotateDevice(): Promise<void> {
    try {
      const cur = await this._adb.createSocketAndWait('shell:settings get system user_rotation').catch(() => '0')
      const next = ((parseInt(cur.trim()) || 0) + 1) % 4
      await this._adb.createSocketAndWait('shell:settings put system accelerometer_rotation 0')
      await this._adb.createSocketAndWait(`shell:settings put system user_rotation ${next}`)
    } catch {
      // 降级：回退到 scrcpy 协议旋转
      this._service.getController()?.rotateDevice()
    }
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

  private consumeClipboardStream(): void {
    const stream = this._service.getClipboardStream()
    if (!stream) return

    const consume = async () => {
      for await (const text of stream) {
        if (!this._consuming) break
        this._deviceClipboardCb?.(text)
      }
    }
    consume().catch(() => {})
  }

  /** 注册设备剪贴板变化回调（设备 → 浏览器） */
  onDeviceClipboard(callback: (text: string) => void): void {
    this._deviceClipboardCb = callback
  }

  /** 设置设备剪贴板（浏览器 → 设备），paste=true 时直接粘贴 */
  setDeviceClipboard(text: string, paste: boolean): void {
    this._service.getController()?.setClipboard(text, paste)
  }

  /** 注册剪贴板快捷键处理（Ctrl+C 拉取 / Ctrl+Shift+V 推送 / 原生 Ctrl+V 直接粘贴文本） */
  setClipboardShortcuts(onCopy: () => void, onPaste: () => void, onPasteText?: (text: string) => void): void {
    this._copyShortcutCb = onCopy
    this._pasteShortcutCb = onPaste
    this._pasteTextCb = onPasteText ?? null
  }

  /** 开始录屏（画面 + 音频） */
  startRecording(): void {
    if (!this._canvas) return
    const audioStream = this._audioPlayer.getMediaStream() ?? undefined
    this._recorder.start(this._canvas, audioStream)
  }

  /** 停止录屏并下载 webm */
  async stopRecording(): Promise<void> {
    const blob = await this._recorder.stop()
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `webscrcpy-${Date.now()}.webm`
    a.click()
    URL.revokeObjectURL(url)
  }

  isRecording(): boolean {
    return this._recorder.isRecording()
  }

  private attachControlBridge(canvas: HTMLCanvasElement): void {
    const controller = this._service.getController()
    if (!controller) return

    // 使用默认设备尺寸，后续视频帧会更新
    const resolution = this._renderer.getResolution()
    const width = resolution?.width ?? 1080
    const height = resolution?.height ?? 1920

    this._bridge = new ControlBridge(controller, width, height)
    this._bridge.setClipboardShortcuts(
      () => this._copyShortcutCb?.(),
      () => this._pasteShortcutCb?.(),
      (text) => this._pasteTextCb?.(text),
    )
    this._bridge.attach(canvas)
  }
}
