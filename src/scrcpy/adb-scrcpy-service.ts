import type { Adb } from '@yume-chan/adb'
import type {
  ScrcpyControllerInterface,
  ScrcpyServiceInterface,
  ScrcpyStartOptions,
  ScrcpyState,
  ScrcpyVideoPacket,
} from './types'
import { SCRCPY_DEFAULT_OPTIONS } from './types'

export interface ScrcpyClientResult {
  videoStream: AsyncIterable<ScrcpyVideoPacket>
  audioStream?: AsyncIterable<ScrcpyVideoPacket> | null
  clipboardStream?: AsyncIterable<string> | null
  controller: ScrcpyControllerInterface
  close(): Promise<void>
}

type FetchBinary = () => Promise<ReadableStream<Uint8Array>>
type StartScrcpy = (adb: Adb, binary: ReadableStream<Uint8Array>, options: Required<ScrcpyStartOptions>) => Promise<ScrcpyClientResult>

export class AdbScrcpyService implements ScrcpyServiceInterface {
  private _state: ScrcpyState = 'idle'
  private _adb: Adb
  private _fetchBinary: FetchBinary
  private _startScrcpy: StartScrcpy
  private _stateCallbacks: Array<(state: ScrcpyState) => void> = []
  private _videoStream: AsyncIterable<ScrcpyVideoPacket> | null = null
  private _audioStream: AsyncIterable<ScrcpyVideoPacket> | null = null
  private _clipboardStream: AsyncIterable<string> | null = null
  private _controller: ScrcpyControllerInterface | null = null
  private _clientClose: (() => Promise<void>) | null = null

  get state(): ScrcpyState {
    return this._state
  }

  constructor(adb: Adb, fetchBinary?: FetchBinary, startScrcpy?: StartScrcpy) {
    this._adb = adb
    this._fetchBinary = fetchBinary ?? (async () => {
      const response = await fetch('/scrcpy-server.jar')
      if (!response.ok) throw new Error('无法加载 Scrcpy Server')
      return response.body!
    })
    this._startScrcpy = startScrcpy ?? defaultStartScrcpy
  }

  async start(options?: ScrcpyStartOptions): Promise<void> {
    const merged = { ...SCRCPY_DEFAULT_OPTIONS, ...options }
    try {
      this.setState('pushing')
      const binary = await this._fetchBinary()

      this.setState('starting')
      const result = await this._startScrcpy(this._adb, binary, merged)

      this._videoStream = result.videoStream
      this._audioStream = result.audioStream ?? null
      this._clipboardStream = result.clipboardStream ?? null
      this._controller = result.controller
      this._clientClose = result.close
      this.setState('streaming')
    } catch (error) {
      this.setState('error')
      throw error
    }
  }

  async stop(): Promise<void> {
    if (this._clientClose) {
      await this._clientClose()
      this._clientClose = null
    }
    this._videoStream = null
    this._audioStream = null
    this._clipboardStream = null
    this._controller = null
    this.setState('stopped')
  }

  onStateChange(callback: (state: ScrcpyState) => void): void {
    this._stateCallbacks.push(callback)
  }

  getVideoStream(): AsyncIterable<ScrcpyVideoPacket> | null {
    return this._videoStream
  }

  getAudioStream(): AsyncIterable<ScrcpyVideoPacket> | null {
    return this._audioStream
  }

  getClipboardStream(): AsyncIterable<string> | null {
    return this._clipboardStream
  }

  getController(): ScrcpyControllerInterface | null {
    return this._controller
  }

  private setState(state: ScrcpyState): void {
    this._state = state
    this._stateCallbacks.forEach((cb) => cb(state))
  }
}

async function defaultStartScrcpy(
  _adb: Adb,
  _binary: ReadableStream<Uint8Array>,
  _options: Required<ScrcpyStartOptions>,
): Promise<ScrcpyClientResult> {
  throw new Error('默认 startScrcpy 未实现，需要注入真实实现')
}
