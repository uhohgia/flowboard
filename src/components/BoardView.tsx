import { useCallback, useEffect, useState } from 'react'
import { COLUMNS, type Board, type CardData, type CardInput, type Status } from '../types'
import { supabase } from '../supabase'
import { deleteCard, fetchBoard, fetchCards, insertCard, moveCard, updateCardFields } from '../db'
import { dashboardHref } from '../lib/route'
import { Alert, SubNavbar } from './ui'
import { Column } from './Column'
import { CardModal } from './CardModal'
import { Toast, ToastRegion } from './Toast'
import styles from './BoardView.module.css'

interface DeletedToast {
  id: string
  card: CardData
}

type ModalState = { mode: 'create'; status: Status } | { mode: 'edit'; card: CardData } | null

const GAP = 1000

export function BoardView({ boardId }: { boardId: string }) {
  const [board, setBoard] = useState<Board | null>(null)
  const [cards, setCards] = useState<CardData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modal, setModal] = useState<ModalState>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<DeletedToast[]>([])

  const reload = useCallback(async () => {
    try {
      setCards(await fetchCards(boardId))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load cards')
    }
  }, [boardId])

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchBoard(boardId), fetchCards(boardId)])
      .then(([b, c]) => {
        if (cancelled) return
        setBoard(b)
        setCards(c)
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'Failed to load board'))
      .finally(() => !cancelled && setLoading(false))

    // Live updates: refetch whenever a card on this board changes.
    const channel = supabase
      .channel(`cards-${boardId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cards' }, () => void reload())
      .subscribe()
    return () => {
      cancelled = true
      void supabase.removeChannel(channel)
    }
  }, [boardId, reload])

  /** Fire a DB write; on failure show the error and resync from the server. */
  const persist = (op: Promise<void>) => {
    op.catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      void reload()
    })
  }

  const closeModal = () => setModal(null)

  const handleSave = (input: CardInput) => {
    if (!modal) return
    if (modal.mode === 'create') {
      const last = cards.reduce((max, c) => (c.status === modal.status ? Math.max(max, c.position) : max), 0)
      const card: CardData = { ...input, id: crypto.randomUUID(), boardId, status: modal.status, position: last + GAP }
      setCards((prev) => [...prev, card])
      persist(insertCard(card))
    } else {
      const id = modal.card.id
      setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...input } : c)))
      persist(updateCardFields(id, input))
    }
    closeModal()
  }

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id))

  const handleDelete = (id: string) => {
    const card = cards.find((c) => c.id === id)
    if (!card) return
    setCards((prev) => prev.filter((c) => c.id !== id))
    persist(deleteCard(id))
    setToasts((prev) => [...prev, { id: crypto.randomUUID(), card }])
    setModal(null)
  }

  const handleUndo = (toast: DeletedToast) => {
    if (!cards.some((c) => c.id === toast.card.id)) {
      setCards((prev) => [...prev, toast.card])
      persist(insertCard(toast.card))
    }
    dismissToast(toast.id)
  }

  const handleDrop = (status: Status, beforeId: string | null) => {
    const id = draggingId
    setDraggingId(null)
    if (!id || id === beforeId) return
    if (!cards.some((c) => c.id === id)) return

    const column = cards.filter((c) => c.status === status && c.id !== id).sort((a, b) => a.position - b.position)
    const idx = beforeId ? column.findIndex((c) => c.id === beforeId) : -1
    let position: number
    if (idx === -1) {
      position = (column.length ? column[column.length - 1].position : 0) + GAP
    } else {
      const next = column[idx].position
      position = idx === 0 ? next - GAP : (column[idx - 1].position + next) / 2
    }

    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, status, position } : c)))
    persist(moveCard(id, status, position))
  }

  if (loading) return <p className={styles.status}>Loading board…</p>

  if (!board) {
    return (
      <div className={styles.status}>
        <p>This board doesn’t exist or you don’t have access to it.</p>
        <a className={styles.back} href={dashboardHref}>
          Back to boards
        </a>
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <SubNavbar title={board.name} detail={`${COLUMNS.length} columns`} />

      <main className={styles.main}>
        {error && (
          <div className={styles.alert}>
            <Alert tone="error">{error}</Alert>
          </div>
        )}
        <div className={styles.columns}>
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              cards={cards.filter((c) => c.status === col.id).sort((a, b) => a.position - b.position)}
              draggingId={draggingId}
              onAdd={(status) => setModal({ mode: 'create', status })}
              onEdit={(card) => setModal({ mode: 'edit', card })}
              onDragStart={setDraggingId}
              onDragEnd={() => setDraggingId(null)}
              onDrop={handleDrop}
            />
          ))}
        </div>
      </main>

      <ToastRegion>
        {toasts.map((t) => (
          <Toast
            key={t.id}
            message={`Deleted “${t.card.title}”`}
            onUndo={() => handleUndo(t)}
            onDismiss={() => dismissToast(t.id)}
          />
        ))}
      </ToastRegion>

      {modal && (
        <CardModal
          card={modal.mode === 'edit' ? modal.card : null}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={closeModal}
        />
      )}
    </div>
  )
}
