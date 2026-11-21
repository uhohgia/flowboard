import styles from './Avatar.module.css'

export function Avatar({ name }: { name: string }) {
  return (
    <span className={styles.avatar} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase() || 'U'}
    </span>
  )
}
