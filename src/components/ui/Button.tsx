import type { ComponentProps } from 'react'
import { cx } from '../../lib/cx'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'ghost' | 'danger-text' | 'subtle' | 'link'

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  /** URL of an icon SVG (from `assets/icons`) shown before the label. */
  icon?: string
  fullWidth?: boolean
}

export function Button({ variant = 'primary', icon, fullWidth, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={cx(styles.button, styles[variant], fullWidth && styles.full, className)} {...rest}>
      {icon && <img src={icon} alt="" />}
      {children}
    </button>
  )
}
