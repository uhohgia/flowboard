import { useEffect, useRef, type ReactNode } from 'react'
import styles from './Toast.module.css'

export const TOAST_DURATION_MS = 5000

interface Props {
  message: string
  onUndo: () => void
  onDismiss: () => void
}

export function Toast({ message, onUndo, onDismiss }: Props) {
  const dismissRef = useRef(onDismiss)
  useEffect(() => {
    dismissRef.current = onDismiss
  })

  useEffect(() => {
    const t = setTimeout(() => dismissRef.current(), TOAST_DURATION_MS)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className={styles.toast} role="status">
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.undo} onClick={onUndo}>
        Undo
      </button>
      <button type="button" className={styles.close} aria-label="Dismiss" onClick={onDismiss}>
        ✕
      </button>
      <span className={styles.bar} style={{ animationDuration: `${TOAST_DURATION_MS}ms` }} />
    </div>
  )
}

export function ToastRegion({ children }: { children: ReactNode }) {
  return (
    <div className={styles.region} aria-live="polite">
      {children}
    </div>
  )
}
