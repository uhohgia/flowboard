import { useEffect, useId, useRef, type ReactNode } from 'react'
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

/**
 * A native modal dialog: focus stays inside, the page behind can't be reached, and focus goes back
 * to where it was on close. Mark the field to focus first with `data-autofocus`.
 */
export function Modal({ title, onClose, size = 'sm', showClose = false, dirty = false, children }: ModalProps) {
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const opener = document.activeElement as HTMLElement | null
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  const requestClose = () => {
    if (!dirty || window.confirm('Discard your unsaved changes?')) onClose()
  }

  return (
    <dialog
      ref={ref}
      className={cx(styles.dialog, styles[size])}
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.preventDefault() // decide here, so unsaved changes are checked first
        requestClose()
      }}
      onCancel={(e) => {
        e.preventDefault()
        requestClose()
      }}
      onClose={() => {
        if (!ref.current?.open) onClose() // closed by the browser itself
      }}
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return // only the backdrop, not the panel
        e.preventDefault()
        requestClose()
      }}
    >
      <div className={styles.panel}>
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
    </dialog>
  )
}

/** Right-aligned row for modal buttons. */
export function ModalActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>
}
