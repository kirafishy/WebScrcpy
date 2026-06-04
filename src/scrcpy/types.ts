export type ScrcpyState = 'idle' | 'pushing' | 'starting' | 'streaming' | 'error' | 'stopped'

export interface ScrcpyStartOptions {
  maxSize?: number
  maxFps?: number
  bitRate?: number
  videoCodec?: 'h264'
  audio?: boolean
  audioCodec?: 'opus'
}

export const SCRCPY_DEFAULT_OPTIONS: Required<ScrcpyStartOptions> = {
  maxSize: 1920,
  maxFps: 60,
  bitRate: 8_000_000,
  videoCodec: 'h264',
  audio: true,
  audioCodec: 'opus',
}

export interface ScrcpyVideoPacket {
  type: 'configuration' | 'data'
  keyframe?: boolean
  pts?: bigint
  data: Uint8Array
}

export type TouchAction = 'down' | 'move' | 'up'
export type KeyAction = 'down' | 'up'

export interface ScrcpyControllerInterface {
  injectTouch(action: TouchAction, x: number, y: number, width: number, height: number, pointerId?: bigint): void
  injectKeycode(action: KeyAction, keycode: number, metaState: number): void
  injectScroll(x: number, y: number, dx: number, dy: number, width: number, height: number): void
  injectText(text: string): void
  setScreenPower(on: boolean): void
  backOrScreenOn(): void
  resetVideo(): void
  setClipboard(text: string, paste: boolean): void
  rotateDevice(): void
}

export interface ScrcpyServiceInterface {
  readonly state: ScrcpyState
  start(options?: ScrcpyStartOptions): Promise<void>
  stop(): Promise<void>
  onStateChange(callback: (state: ScrcpyState) => void): void
  getVideoStream(): AsyncIterable<ScrcpyVideoPacket> | null
  getController(): ScrcpyControllerInterface | null
}

export interface VideoRenderer {
  attach(canvas: HTMLCanvasElement): void
  feed(packet: ScrcpyVideoPacket): void
  detach(): void
  getResolution(): { width: number; height: number } | null
}
