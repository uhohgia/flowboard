import { dashboardHref } from '../../lib/route'
import { Avatar } from './Avatar'
import { Logo } from './Logo'
import styles from './Navbar.module.css'

interface NavbarProps {
  userEmail: string
  onSignOut: () => void
}

/** Primary app bar: brand, Boards link, user + sign out. */
export function Navbar({ userEmail, onSignOut }: NavbarProps) {
  return (
    <header className={styles.navbar}>
      <nav className={styles.left} aria-label="Main">
        <a className={styles.brand} href={dashboardHref}>
          <Logo />
          <span>FlowBoard</span>
        </a>
        <a href={dashboardHref}>Boards</a>
      </nav>
      <div className={styles.right}>
        <Avatar name={userEmail} />
        <button type="button" className={styles.signOut} onClick={onSignOut} title={userEmail}>
          Sign out
        </button>
      </div>
    </header>
  )
}

interface SubNavbarProps {
  title: string
  detail?: string
}

/** Secondary bar for a board: "Boards / <name>  3 columns". */
export function SubNavbar({ title, detail }: SubNavbarProps) {
  return (
    <div className={styles.sub}>
      <a className={styles.crumb} href={dashboardHref}>
        Boards
      </a>
      <span className={styles.sep} aria-hidden="true">
        /
      </span>
      <h1 className={styles.title}>{title}</h1>
      {detail && <span className={styles.detail}>{detail}</span>}
    </div>
  )
}
