import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Alert.module.css'

export function Alert({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  return (
    <p className={cx(styles.alert, styles[tone])} role={tone === 'error' ? 'alert' : undefined}>
      {children}
    </p>
  )
}
