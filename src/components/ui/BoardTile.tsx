import styles from './BoardTile.module.css'

interface BoardTileProps {
  title: string
  /** Pre-formatted secondary line, e.g. "May 7, 2026". */
  subtitle: string
  href: string
}

/** Project board card on the dashboard. */
export function BoardTile({ title, subtitle, href }: BoardTileProps) {
  return (
    <a className={styles.tile} href={href}>
      <span className={styles.title}>{title}</span>
      <span className={styles.subtitle}>{subtitle}</span>
    </a>
  )
}
