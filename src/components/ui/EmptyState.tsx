import type { ReactNode } from 'react'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  /** URL of an icon SVG shown above the message. */
  icon?: string
  children: ReactNode
}

/** Dashed drop-zone style placeholder ("Drop a card here or add one below"). */
export function EmptyState({ icon, children }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      {icon && <img src={icon} alt="" />}
      <p className={styles.text}>{children}</p>
    </div>
  )
}
