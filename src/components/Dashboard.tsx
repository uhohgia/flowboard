import { useEffect, useState } from 'react'
import type { Board } from '../types'
import { createBoard, fetchBoards } from '../db'
import { plus18 } from '../assets/icons'
import { formatTimestamp } from '../lib/format'
import { boardHref } from '../lib/route'
import { Alert, BoardTile, Button, EmptyState } from './ui'
import { CreateBoardModal } from './CreateBoardModal'
import styles from './Dashboard.module.css'

export function Dashboard() {
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchBoards()
      .then((b) => !cancelled && setBoards(b))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'Failed to load boards'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  const handleCreate = async (name: string) => {
    const board = await createBoard(name)
    window.location.hash = boardHref(board.id)
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.header}>
          <h1 className={styles.title}>My Boards</h1>
          <Button icon={plus18} onClick={() => setCreating(true)}>
            New Board
          </Button>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        {loading ? (
          <p className={styles.status}>Loading boards…</p>
        ) : boards.length === 0 ? (
          <EmptyState>No boards yet. Create your first one with “New Board”.</EmptyState>
        ) : (
          <ul className={styles.grid}>
            {boards.map((b) => (
              <li key={b.id}>
                <BoardTile title={b.name} subtitle={formatTimestamp(b.createdAt)} href={boardHref(b.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {creating && <CreateBoardModal onCreate={handleCreate} onClose={() => setCreating(false)} />}
    </main>
  )
}
