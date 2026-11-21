import type { ComponentProps, ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Field.module.css'

interface FieldProps {
  label: string
  /** `default` = 14px medium (Name, Email); `caps` = small uppercase (Description, Priority). */
  labelStyle?: 'default' | 'caps'
  children: ReactNode
}

/** Label + control. Wraps the control in a <label> so it's accessible without ids. */
export function Field({ label, labelStyle = 'default', children }: FieldProps) {
  return (
    <label className={styles.field}>
      <span className={labelStyle === 'caps' ? styles.labelCaps : styles.label}>{label}</span>
      {children}
    </label>
  )
}

interface ControlProps {
  /** Compact control (38px) used in side-by-side field pairs. */
  compact?: boolean
}

export function Input({ compact, className, ...rest }: ControlProps & ComponentProps<'input'>) {
  return <input className={cx(styles.control, compact && styles.compact, className)} {...rest} />
}

export function Textarea({ className, ...rest }: ComponentProps<'textarea'>) {
  return <textarea className={cx(styles.control, styles.textarea, className)} {...rest} />
}

export function Select({ compact, className, children, ...rest }: ControlProps & ComponentProps<'select'>) {
  return (
    <select className={cx(styles.control, compact && styles.compact, className)} {...rest}>
      {children}
    </select>
  )
}
