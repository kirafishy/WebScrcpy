export interface HotkeyConfig {
  screenshot: string
  toggleRecord: string
  rotate: string
  toggleMute: string
}

export const DEFAULT_HOTKEYS: HotkeyConfig = {
  screenshot: 'F12',
  toggleRecord: 'F11',
  rotate: 'F9',
  toggleMute: 'F10',
}
