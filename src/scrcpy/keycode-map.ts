/**
 * DOM KeyboardEvent.code → Android keycode 映射表
 * 参考: https://developer.android.com/reference/android/view/KeyEvent
 */
export const KEYCODE_MAP: Record<string, number> = {
  // 功能键
  Enter: 66,
  Backspace: 67,
  Delete: 112,
  Escape: 4, // KEYCODE_BACK
  Tab: 61,
  Space: 62,
  Home: 3, // KEYCODE_HOME
  End: 123,
  PageUp: 92,
  PageDown: 93,

  // 方向键
  ArrowUp: 19,
  ArrowDown: 20,
  ArrowLeft: 21,
  ArrowRight: 22,

  // 音量/电源
  VolumeUp: 24,
  VolumeDown: 25,
  Power: 26,

  // 数字键 0-9
  Digit0: 7,
  Digit1: 8,
  Digit2: 9,
  Digit3: 10,
  Digit4: 11,
  Digit5: 12,
  Digit6: 13,
  Digit7: 14,
  Digit8: 15,
  Digit9: 16,

  // 字母键 A-Z
  KeyA: 29,
  KeyB: 30,
  KeyC: 31,
  KeyD: 32,
  KeyE: 33,
  KeyF: 34,
  KeyG: 35,
  KeyH: 36,
  KeyI: 37,
  KeyJ: 38,
  KeyK: 39,
  KeyL: 40,
  KeyM: 41,
  KeyN: 42,
  KeyO: 43,
  KeyP: 44,
  KeyQ: 45,
  KeyR: 46,
  KeyS: 47,
  KeyT: 48,
  KeyU: 49,
  KeyV: 50,
  KeyW: 51,
  KeyX: 52,
  KeyY: 53,
  KeyZ: 54,

  // 符号键
  Minus: 69,
  Equal: 70,
  BracketLeft: 71,
  BracketRight: 72,
  Backslash: 73,
  Semicolon: 74,
  Quote: 75,
  Comma: 55,
  Period: 56,
  Slash: 76,
  Backquote: 68,
}
