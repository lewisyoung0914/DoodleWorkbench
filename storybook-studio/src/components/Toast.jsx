import { useEffect } from 'react'
import { Icon } from './Icons.jsx'

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(onClose, toast.duration || 3600)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null
  const icon = toast.tone === 'error' ? 'close' : toast.tone === 'info' ? 'sparkles' : 'check'
  return (
    <div className={`toast toast-${toast.tone || 'success'}`} role="status">
      <span className="toast-icon"><Icon name={icon} size={16} /></span>
      <span>{toast.message}</span>
      <button type="button" onClick={onClose} aria-label="关闭提示"><Icon name="close" size={14} /></button>
    </div>
  )
}
