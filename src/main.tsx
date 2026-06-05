import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { WebUsbAdbTransport } from './adb/webusb-transport'
import { App } from './App'
import { ToastContainer } from './components/Toast'

const transport = new WebUsbAdbTransport()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App deviceTransport={transport} />
    <ToastContainer />
  </StrictMode>,
)
