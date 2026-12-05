import type { ReactNode } from 'react'
import styles from './Toast.module.css'

interface Props {
  message: string
  onUndo: () => void
  onDismiss: () => void
}

/** Stays until Undo or Dismiss, so nobody has to race a timer. */
export function Toast({ message, onUndo, onDismiss }: Props) {
  return (
    <div className={styles.toast}>
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.undo} aria-label={`Undo: ${message}`} onClick={onUndo}>
        Undo
      </button>
      <button type="button" className={styles.close} aria-label={`Dismiss: ${message}`} onClick={onDismiss}>
        ✕
      </button>
    </div>
  )
}

export function ToastRegion({ children }: { children: ReactNode }) {
  return (
    <section className={styles.region} aria-label="Undo">
      {children}
    </section>
  )
}
