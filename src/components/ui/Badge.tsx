import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Badge.module.css'

export type BadgeTone = 'high' | 'medium' | 'low' | 'neutral'

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={cx(styles.badge, styles[tone])}>{children}</span>
}
