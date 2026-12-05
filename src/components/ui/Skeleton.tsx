import { cx } from '../../lib/cx'
import styles from './Skeleton.module.css'

/** Pulsing placeholder shown while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx(styles.block, className)} />
}
