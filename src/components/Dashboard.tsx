import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { Board } from '../types'
import { createBoard, fetchBoards, importBoard } from '../db'
import { parseBoardFile } from '../lib/transfer'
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
  const [importing, setImporting] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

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

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same file again
    if (!file) return
    setImporting(true)
    setError(null)
    try {
      if (file.size > 5_000_000) throw new Error('That file is too large to be a FlowBoard export.')
      const board = await importBoard(parseBoardFile(await file.text()))
      window.location.hash = boardHref(board.id)
    } catch (err) {
      setError(`Import failed. ${err instanceof Error ? err.message : ''}`)
      setImporting(false)
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.header}>
          <h1 className={styles.title}>My Boards</h1>
          <div className={styles.actions}>
            <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={handleImport} />
            <Button variant="ghost" disabled={importing} onClick={() => fileInput.current?.click()}>
              {importing ? 'Importing…' : 'Import JSON'}
            </Button>
            <Button icon={plus18} onClick={() => setCreating(true)}>
              New Board
            </Button>
          </div>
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
