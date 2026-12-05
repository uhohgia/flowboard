import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { Board } from '../types'
import { createBoard, fetchBoards, fetchCardSummaries, importBoard, type CardSummary } from '../db'
import { announce } from '../lib/announce'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { isOverdue } from '../lib/due'
import { friendlyError } from '../lib/errors'
import { BackupFileError, parseBoardFile } from '../lib/transfer'
import { plus18 } from '../assets/icons'
import { formatTimestamp } from '../lib/format'
import { boardHref } from '../lib/route'
import { Alert, BoardTile, Button, EmptyState, Skeleton } from './ui'
import { CreateBoardModal } from './CreateBoardModal'
import styles from './Dashboard.module.css'

export function Dashboard() {
  useDocumentTitle('My Boards')
  const [boards, setBoards] = useState<Board[]>([])
  const [summaries, setSummaries] = useState<CardSummary[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [creating, setCreating] = useState(false)
  const [importing, setImporting] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    fetchBoards()
      .then((b) => !cancelled && setBoards(b))
      .catch((e: unknown) => !cancelled && setLoadError(friendlyError(e)))
      .finally(() => !cancelled && setLoading(false))
    // Counts are a bonus: if they fail, tiles show the creation date instead.
    fetchCardSummaries()
      .then((s) => !cancelled && setSummaries(s))
      .catch(console.error)
    return () => {
      cancelled = true
    }
  }, [attempt])

  useEffect(() => {
    if (loading) announce('Loading boards')
    else if (!loadError) announce('Boards loaded')
  }, [loading, loadError])

  useEffect(() => {
    if (importing) announce('Restoring from backup')
  }, [importing])

  const describe = (board: Board) => {
    if (!summaries) return { subtitle: `Created ${formatTimestamp(board.createdAt)}` }
    const cards = summaries.filter((c) => c.boardId === board.id)
    const open = cards.filter((c) => c.status !== 'done').length
    const overdue = cards.filter(isOverdue).length
    const subtitle = cards.length === 0 ? 'No cards yet' : `${open} open · ${cards.length - open} archived`
    return { subtitle, warning: overdue ? `${overdue} overdue` : undefined }
  }

  const retryLoad = () => {
    setLoadError(null)
    setLoading(true)
    setAttempt((n) => n + 1)
  }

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
      if (file.size > 5_000_000) throw new BackupFileError('That file is too large to be a FlowBoard backup.')
      const board = await importBoard(parseBoardFile(await file.text()))
      window.location.hash = boardHref(board.id)
    } catch (err) {
      setError(`Restore failed. ${err instanceof BackupFileError ? err.message : friendlyError(err)}`)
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
              {importing ? 'Restoring…' : 'Restore from backup'}
            </Button>
            <Button icon={plus18} onClick={() => setCreating(true)}>
              New Board
            </Button>
          </div>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        {loading ? (
          <div className={styles.grid} aria-busy="true">
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        ) : loadError ? (
          <div className={styles.failed}>
            <Alert tone="error">Your boards couldn’t be loaded. {loadError}</Alert>
            <Button onClick={retryLoad}>Retry</Button>
          </div>
        ) : boards.length === 0 ? (
          <EmptyState>No boards yet. Create your first one with “New Board”.</EmptyState>
        ) : (
          <ul className={styles.grid}>
            {boards.map((b) => (
              <li key={b.id}>
                <BoardTile title={b.name} {...describe(b)} href={boardHref(b.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {creating && <CreateBoardModal onCreate={handleCreate} onClose={() => setCreating(false)} />}
    </main>
  )
}
