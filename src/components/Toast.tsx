import { useEffect, useRef, useState, type ReactNode } from 'react'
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

  // The countdown stops while the pointer is over the toast, then carries on where it left off.
  const [paused, setPaused] = useState(false)
  const remaining = useRef(TOAST_DURATION_MS)
  useEffect(() => {
    if (paused) return
    const started = Date.now()
    const t = setTimeout(() => dismissRef.current(), remaining.current)
    return () => {
      clearTimeout(t)
      remaining.current -= Date.now() - started
    }
  }, [paused])

  return (
    <div className={styles.toast} role="status" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.undo} onClick={onUndo}>
        Undo
      </button>
      <button type="button" className={styles.close} aria-label="Dismiss" onClick={onDismiss}>
        ✕
      </button>
      <span className={styles.bar} style={{ animationDuration: `${TOAST_DURATION_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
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
