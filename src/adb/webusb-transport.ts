import { Adb, AdbDaemonTransport } from '@yume-chan/adb'
import AdbWebCredentialStore from '@yume-chan/adb-credential-web'
import { AdbDaemonWebUsbDeviceManager } from '@yume-chan/adb-daemon-webusb'
import type { AdbConnection, AdbTransportService } from './transport'
import type { DeviceInfo } from './types'

class WebUsbAdbConnection implements AdbConnection {
  private _adb: Adb
  private _serial: string
  private _usbConnection: any
  private _disconnectCallbacks: Array<() => void> = []

  constructor(adb: Adb, serial: string, usbConnection: any) {
    this._adb = adb
    this._serial = serial
    this._usbConnection = usbConnection
    this._adb.disconnected.then(() => {
      this._disconnectCallbacks.forEach((cb) => cb())
    })
  }

  get serial(): string {
    return this._serial
  }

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
    return await this._adb.createSocketAndWait(`shell:${command}`)
  }

  async disconnect(): Promise<void> {
    await this._adb.close().catch(() => {})
    await this._usbConnection.close().catch(() => {})
  }

  onDisconnect(callback: () => void): void {
    this._disconnectCallbacks.push(callback)
  }

  getAdb(): Adb {
    return this._adb
  }
}

export class WebUsbAdbTransport implements AdbTransportService {
  private _credentialStore: AdbWebCredentialStore

  constructor() {
    this._credentialStore = new AdbWebCredentialStore('WebScrcpy')
  }

  async requestDevice(): Promise<AdbConnection> {
    const manager = AdbDaemonWebUsbDeviceManager.BROWSER
    if (!manager) {
      throw new DOMException('WebUSB 不可用', 'NotSupportedError')
    }

    const device = await manager.requestDevice()
    if (!device) {
      throw new DOMException('未选择设备', 'NotFoundError')
    }

    // 断开后重连时内部状态可能残留，无条件重试一次
    let connection
    try {
      connection = await device.connect()
    } catch {
      connection = await device.connect()
    }
    const transport = await AdbDaemonTransport.authenticate({
      serial: device.serial,
      connection,
      credentialStore: this._credentialStore,
    })

    const adb = new Adb(transport)
    return new WebUsbAdbConnection(adb, device.serial, connection)
  }
}
