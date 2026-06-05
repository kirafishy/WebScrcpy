import { CheckCircle, X } from 'lucide-react'
import { useEffect, useState } from 'react'

export interface ToastItem { id: number; message: string; duration?: number }

let _show: ((msg: string, duration?: number) => void) | null = null
let _counter = 0

export function showToast(message: string, duration = 2000) {
  _show?.(message, duration)
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    _show = (message, duration = 2000) => {
      const id = ++_counter
      setToasts((prev) => [...prev, { id, message, duration }])
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration)
    }
    return () => { _show = null }
  }, [])

  if (!toasts.length) return null
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <CheckCircle size={16} className="toast-icon" aria-hidden="true" />
          <span className="toast-message">{t.message}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="关闭"
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
