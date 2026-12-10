import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icons.jsx'

export function Modal({ open, onClose, title, eyebrow, children, footer, size = 'md', className = '' }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className={`modal-layer modal-${size} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
      <button className="modal-scrim" type="button" aria-label="关闭" onClick={onClose} />
      <div className="modal-card">
        <div className="modal-head">
          <div>
            {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
            {title ? <h2>{title}</h2> : null}
          </div>
          <button className="icon-button subtle" type="button" onClick={onClose} aria-label="关闭">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ open, title, description, confirmLabel = '确定', tone = 'danger', onConfirm, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      eyebrow="请确认"
      size="sm"
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>再想想</button>
          <button type="button" className={`btn ${tone === 'danger' ? 'danger' : 'primary'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="dialog-copy">{description}</p>
    </Modal>
  )
}
