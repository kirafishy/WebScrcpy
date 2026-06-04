interface UsbDevice {
  serialNumber: string
}

interface UsbDisconnectEvent {
  device: UsbDevice
}

export function registerDisconnectHandler(
  usb: { addEventListener: EventTarget['addEventListener']; removeEventListener: EventTarget['removeEventListener'] },
  serial: string,
  onDisconnect: () => void,
): () => void {
  const handler = (event: Event) => {
    const usbEvent = event as unknown as UsbDisconnectEvent
    if (usbEvent.device?.serialNumber === serial) {
      onDisconnect()
    }
  }

  usb.addEventListener('disconnect', handler)
  return () => usb.removeEventListener('disconnect', handler)
}

export async function cleanupAllSessions(
  sessions: Array<{ disconnect(): Promise<void> }>,
): Promise<void> {
  await Promise.allSettled(sessions.map((s) => s.disconnect()))
}
