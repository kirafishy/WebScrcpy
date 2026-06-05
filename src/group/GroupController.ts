import type { ScrcpySession } from '../scrcpy/session'

/** 广播安全操作（Home/Back/音量等）到多台设备，不广播鼠标触控（高风险） */
export class GroupController {
  private _sessions: Map<string, ScrcpySession> = new Map()

  add(serial: string, session: ScrcpySession) { this._sessions.set(serial, session) }
  remove(serial: string) { this._sessions.delete(serial) }
  clear() { this._sessions.clear() }
  get size() { return this._sessions.size }

  pressKey(keycode: number) {
    for (const s of this._sessions.values()) s.pressKey(keycode)
  }
  rotateDevice() {
    for (const s of this._sessions.values()) s.rotateDevice()
  }
  setScreenPower(on: boolean) {
    for (const s of this._sessions.values()) s.setScreenPower(on)
  }
  setDeviceClipboard(text: string) {
    for (const s of this._sessions.values()) s.setDeviceClipboard(text, true)
  }
}
