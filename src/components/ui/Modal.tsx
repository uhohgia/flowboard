import { useCallback, useEffect, useId, type ReactNode } from 'react'
import { closeStrokeA, closeStrokeB } from '../../assets/icons'
import { cx } from '../../lib/cx'
import styles from './Modal.module.css'

interface ModalProps {
  title: string
  onClose: () => void
  /** `sm` = 448px (Create board), `md` = 512px (Card). */
  size?: 'sm' | 'md'
  /** Show the ✕ button in the header. */
  showClose?: boolean
  /** The form has unsaved input: ask before closing by Escape, outside click or ✕. */
  dirty?: boolean
  children: ReactNode
}

export function Modal({ title, onClose, size = 'sm', showClose = false, dirty = false, children }: ModalProps) {
  const titleId = useId()

  const requestClose = useCallback(() => {
    if (!dirty || window.confirm('Discard your unsaved changes?')) onClose()
  }, [dirty, onClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [requestClose])

  return (
    <div className={styles.overlay} onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        requestClose()
      }}>
      <div className={cx(styles.panel, styles[size])} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {showClose && (
            <button type="button" className={styles.close} aria-label="Close" onClick={requestClose}>
              <img src={closeStrokeA} alt="" className={styles.stroke} />
              <img src={closeStrokeB} alt="" className={styles.stroke} />
            </button>
          )}
        </header>
        {children}
      </div>
    </div>
  )
}

/** Right-aligned row for modal buttons. */
export function ModalActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>
}
