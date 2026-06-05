import { Adb, AdbDaemonTransport, AdbPacketHeader, AdbPacketSerializeStream } from '@yume-chan/adb'
import type { AdbPacketData } from '@yume-chan/adb'
import AdbWebCredentialStore from '@yume-chan/adb-credential-web'
import { Consumable, DuplexStreamFactory, PushReadableStream, pipeFrom } from '@yume-chan/stream-extra'
import { Uint8ArrayExactReadable } from '@yume-chan/struct'
import type { AdbConnection } from './transport'
import type { DeviceInfo } from './types'

const HEADER_SIZE = 24

function createWsAdbConnection(ws: WebSocket) {
  const duplex = new DuplexStreamFactory<AdbPacketData, Consumable<Uint8Array>>({
    close: () => { if (ws.readyState < WebSocket.CLOSING) ws.close() },
    dispose: () => { if (ws.readyState < WebSocket.CLOSING) ws.close() },
  })

  let buf = new Uint8Array(0)

  const readable = duplex.wrapReadable(
    new PushReadableStream<AdbPacketData>(async (ctrl) => {
      ws.binaryType = 'arraybuffer'
      ws.onmessage = async (ev: MessageEvent) => {
        const incoming = new Uint8Array(ev.data as ArrayBuffer)
        const next = new Uint8Array(buf.length + incoming.length)
        next.set(buf)
        next.set(incoming, buf.length)
        buf = next

        while (buf.length >= HEADER_SIZE) {
          const view = new DataView(buf.buffer, buf.byteOffset, HEADER_SIZE)
          const payloadLength = view.getUint32(12, true)
          const totalSize = HEADER_SIZE + payloadLength
          if (buf.length < totalSize) break

          const headerBytes = buf.slice(0, HEADER_SIZE)
          const reader = new Uint8ArrayExactReadable(headerBytes)
          const header = AdbPacketHeader.deserialize(reader)
          const packet = header as unknown as AdbPacketData
          ;(packet as unknown as Record<string, unknown>).payload = payloadLength > 0 ? buf.slice(HEADER_SIZE, totalSize) : new Uint8Array(0)
          buf = buf.slice(totalSize)
          await ctrl.enqueue(packet)
        }
      }
      ws.onerror = () => { try { ctrl.error(new Error('WebSocket 错误')) } catch { /* 已关闭 */ } }
      ws.onclose = () => { try { ctrl.close() } catch { /* 已关闭 */ } }
    }),
  )

  const writable = pipeFrom(
    duplex.createWritable(
      new Consumable.WritableStream<Uint8Array>({
        write: (chunk) => new Promise<void>((resolve, reject) => {
          try {
            // 确保发送的是普通 ArrayBuffer（避免 SharedArrayBuffer 不兼容）
            ws.send(chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer)
            resolve()
          } catch (e) {
            reject(e)
          }
        }),
      }),
    ),
    new AdbPacketSerializeStream(),
  )

  return { readable, writable }
}

class WifiAdbConnection implements AdbConnection {
  private _adb: Adb
  private _serial: string
  private _disconnectCallbacks: Array<() => void> = []

  constructor(adb: Adb, serial: string) {
    this._adb = adb
    this._serial = serial
    this._adb.disconnected.then(() => this._disconnectCallbacks.forEach((cb) => cb()))
  }

  get serial() { return this._serial }

  async getDeviceInfo(): Promise<DeviceInfo> {
    let marketName = await this._adb.getProp('ro.product.marketname')
    if (!marketName) marketName = await this._adb.getProp('ro.product.vendor.marketname')
    if (!marketName) marketName = await this._adb.getProp('ro.product.odm.marketname')
    if (!marketName) marketName = await this._adb.getProp('ro.product.model')

    const brand = await this._adb.getProp('ro.product.brand')

    let model = ''
    if (marketName) {
      if (brand && !marketName.toLowerCase().startsWith(brand.toLowerCase())) {
        const formattedBrand = brand.charAt(0).toUpperCase() + brand.slice(1)
        model = `${formattedBrand} ${marketName}`
      } else {
        model = marketName
      }
    }

    if (!model) {
      model = this._adb.banner.model || '未知型号'
    }

    const androidVersion = await this._adb.getProp('ro.build.version.release')
    return {
      serial: this._serial,
      model,
      androidVersion: androidVersion || '未知',
    }
  }

  async shell(command: string): Promise<string> {
    return this._adb.createSocketAndWait(`shell:${command}`)
  }

  async disconnect(): Promise<void> {
    await this._adb.close()
  }

  onDisconnect(cb: () => void): void {
    this._disconnectCallbacks.push(cb)
  }

  getAdb(): Adb {
    return this._adb
  }
}

export class WifiAdbTransport {
  private _credentialStore = new AdbWebCredentialStore('WebScrcpy')

  constructor(private _companionUrl = 'ws://localhost:8081') {}

  async connect(host: string, port = 5555): Promise<AdbConnection> {
    const serial = `${host}:${port}`
    const wsUrl = `${this._companionUrl}/adb-proxy?host=${encodeURIComponent(host)}&port=${port}`

    const ws = new WebSocket(wsUrl)
    await new Promise<void>((resolve, reject) => {
      ws.onopen = () => resolve()
      ws.onerror = () => reject(new Error(`无法连接到 Companion Service (${this._companionUrl})`))
    })

    const connection = createWsAdbConnection(ws)
    const transport = await AdbDaemonTransport.authenticate({
      serial,
      connection,
      credentialStore: this._credentialStore,
    })

    return new WifiAdbConnection(new Adb(transport), serial)
  }
}
