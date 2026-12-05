import styles from './BoardTile.module.css'

interface BoardTileProps {
  title: string
  /** Pre-formatted secondary line, e.g. "May 7, 2026". */
  subtitle: string
  /** Highlighted note after the subtitle, e.g. "2 overdue". */
  warning?: string
  href: string
}

/** Project board card on the dashboard. */
export function BoardTile({ title, subtitle, warning, href }: BoardTileProps) {
  return (
    <a className={styles.tile} href={href}>
      <span className={styles.title}>{title}</span>
      <span className={styles.subtitle}>
        {subtitle}
        {warning && <span className={styles.warning}> · {warning}</span>}
      </span>
    </a>
  )
}
