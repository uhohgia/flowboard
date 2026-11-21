import { logoGlyph20, logoGlyph24 } from '../../assets/icons'
import { cx } from '../../lib/cx'
import styles from './Logo.module.css'

/** `sm` = 32px (navbar), `lg` = 48px (auth). */
export function Logo({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  return (
    <span className={cx(styles.logo, styles[size])} aria-hidden="true">
      <img src={size === 'lg' ? logoGlyph24 : logoGlyph20} alt="" />
    </span>
  )
}
