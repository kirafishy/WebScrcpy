export type WebUsbSupportResult =
  | { supported: true }
  | { supported: false; reason: string }

export function checkWebUsbSupport(
  nav: Navigator = navigator,
  isSecureContext: boolean = globalThis.isSecureContext,
): WebUsbSupportResult {
  if (!isSecureContext) {
    return { supported: false, reason: 'WebUSB 要求安全上下文（localhost 或 HTTPS）。' }
  }

  if (!('usb' in nav)) {
    return {
      supported: false,
      reason: '当前浏览器不支持 WebUSB，请使用 Chrome、Edge 或其他 Chromium 浏览器。',
    }
  }

  return { supported: true }
}
