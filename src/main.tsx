import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { WebUsbAdbTransport } from './adb/webusb-transport'
import { App } from './App'

const transport = new WebUsbAdbTransport()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App deviceTransport={transport} />
  </StrictMode>,
)
