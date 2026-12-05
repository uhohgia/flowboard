import { useCallback, useEffect, useRef, useState } from 'react'
import { COLUMNS, type Board, type CardData, type CardInput, type Status } from '../types'
import { supabase } from '../supabase'
import { deleteCard, fetchBoard, fetchCards, insertCard, moveCard, updateCardFields, updateCardTitle } from '../db'
import { dashboardHref } from '../lib/route'
import { announce } from '../lib/announce'
import { downloadBoard } from '../lib/transfer'
import { readBoardCache, removeBoardCache, writeBoardCache } from '../lib/cache'
import { isFiltering, matchesFilter, NO_FILTER } from '../lib/filter'
import { isOverdue } from '../lib/due'
import { friendlyError } from '../lib/errors'
import { sortColumn } from '../lib/sort'
import { cx } from '../lib/cx'
import { readViewPrefs, writeViewPrefs, type ViewPrefs } from '../lib/viewPrefs'
import { useSaveQueue } from '../lib/useSaveQueue'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { Alert, Button, Skeleton, SubNavbar } from './ui'
import { Column } from './Column'
import { CardModal } from './CardModal'
import { FilterBar } from './FilterBar'
import { Toast, ToastRegion } from './Toast'
import styles from './BoardView.module.css'

/** `card` is how it looked before the action, which is what Undo goes back to. */
type UndoToast =
  | { id: string; kind: 'delete'; card: CardData }
  | { id: string; kind: 'move'; card: CardData; to: Status }

type ModalState = { mode: 'create'; status: Status } | { mode: 'edit'; card: CardData } | null

const GAP = 1000
/** Older undo toasts wait behind the newest ones so they don't cover the board. */
const VISIBLE_TOASTS = 3
const UNDO_HINT = 'Undo is available at the end of the page.'

const columnLabel = (status: Status) => COLUMNS.find((c) => c.id === status)?.label ?? status

/** A position that puts a card at `index` within `others` (a column in order, without that card). */
function positionAt(others: CardData[], index: number): number {
  if (others.length === 0) return GAP
  if (index <= 0) return others[0].position - GAP
  if (index >= others.length) return others[others.length - 1].position + GAP
  return (others[index - 1].position + others[index].position) / 2
}

export function BoardView({ boardId }: { boardId: string }) {
  const [cached] = useState(() => readBoardCache(boardId))
  const [board, setBoard] = useState<Board | null>(cached?.board ?? null)
  const [cards, setCards] = useState<CardData[]>(cached?.cards ?? [])
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState<string | null>(null)
  const [modal, setModal] = useState<ModalState>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<UndoToast[]>([])
  const [view, setView] = useState(() => readViewPrefs(boardId))
  const { filter, sort, archiveCollapsed } = view
  const changeView = (change: Partial<ViewPrefs>) => setView((prev) => ({ ...prev, ...change }))

  useEffect(() => writeViewPrefs(boardId, view), [boardId, view])

  useDocumentTitle(board?.name)

  const reload = useCallback(async () => {
    try {
      setCards(await fetchCards(boardId))
      setError(null)
    } catch (e) {
      setError(`The latest cards couldn’t be loaded. ${friendlyError(e)}`)
    }
  }, [boardId])

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchBoard(boardId), fetchCards(boardId)])
      .then(([b, c]) => {
        if (cancelled) return
        setBoard(b)
        setCards(c)
        if (!b) removeBoardCache(boardId) // deleted, or no longer visible to this user
      })
      .catch((e: unknown) => {
        if (cancelled) return
        const message = friendlyError(e)
        setError(cached ? `You’re seeing the copy saved in this browser. ${message}` : message)
      })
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
  }, [boardId, cached, reload])

  useEffect(() => {
    if (board) writeBoardCache({ board, cards })
  }, [board, cards])

  const { failures, retrying, save, retry, dismiss } = useSaveQueue(reload)

  const announcedLoading = useRef(false)
  useEffect(() => {
    if (loading) {
      announcedLoading.current = true
      announce('Loading board')
    } else if (announcedLoading.current && board) {
      // Only after a successful load. Failures are announced by their error message.
      announcedLoading.current = false
      announce('Board loaded')
    }
  }, [loading, board])

  const wasRetrying = useRef(false)
  useEffect(() => {
    if (retrying) announce('Saving…')
    else if (wasRetrying.current && failures.length === 0) announce('Changes saved')
    wasRetrying.current = retrying
  }, [retrying, failures.length])

  // Where to put focus once the screen has updated, for when the focused control moved or vanished.
  const focusNext = useRef<{ cardId?: string; column: Status } | null>(null)
  useEffect(() => {
    const next = focusNext.current
    if (!next) return
    focusNext.current = null
    const find = (selector: string) => document.querySelector<HTMLElement>(selector)
    const target =
      (next.cardId && find(`[data-card-id="${next.cardId}"] [data-card-edit]`)) ||
      find(`[data-testid="column-${next.column}"] [data-add-card]`) ||
      find('[data-add-card]') // the Archive has no Add button
    target?.focus()
  })

  const columnOf = (status: Status) => cards.filter((c) => c.status === status).sort((a, b) => a.position - b.position)

  /** Where focus should go when a card leaves its column: its neighbor, if it has one. */
  const neighborOf = (card: CardData) => {
    const column = sortColumn(cards.filter((c) => c.status === card.status && matchesFilter(c, filter)), sort, card.status === 'done')
    const i = column.findIndex((c) => c.id === card.id)
    return (column[i + 1] ?? column[i - 1])?.id
  }

  const closeModal = () => setModal(null)

  const endOf = (status: Status) => cards.reduce((max, c) => (c.status === status ? Math.max(max, c.position) : max), 0) + GAP

  const applyMove = (id: string, status: Status, position: number) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, status, position } : c)))
    save({ cardId: id, touches: ['place'], run: () => moveCard(id, status, position) })
  }

  const addCard = (card: CardData) => {
    setCards((prev) => [...prev, card])
    save({ cardId: card.id, touches: ['exists'], run: () => insertCard(card) })
  }

  const handleSave = (input: CardInput, status: Status) => {
    if (!modal) return
    if (modal.mode === 'create') {
      const card: CardData = { ...input, id: crypto.randomUUID(), boardId, status, position: endOf(status) }
      addCard(card)
      announce(`Added ${card.title} to ${columnLabel(status)}`)
      // Don't let an active filter hide the card that was just added.
      if (!matchesFilter(card, filter)) changeView({ filter: NO_FILTER })
    } else {
      const id = modal.card.id
      // Only move the card if the column was changed in the form.
      const move = status === modal.card.status ? undefined : { status, position: endOf(status) }
      setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...input, ...move } : c)))
      const touches = ['title', 'details', ...(move ? ['place'] : [])]
      save({ cardId: id, touches, run: () => updateCardFields(id, input, move) })
      announce(move ? `Saved ${input.title} and moved it to ${columnLabel(status)}` : `Saved ${input.title}`)
      focusNext.current = { cardId: id, column: modal.card.status }
    }
    closeModal()
  }

  const handleRename = (id: string, title: string) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)))
    save({ cardId: id, touches: ['title'], run: () => updateCardTitle(id, title) })
  }

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id))

  /** Add an undo toast, replacing any earlier one for the same card. */
  const offerUndo = (toast: UndoToast) => setToasts((prev) => [...prev.filter((t) => t.card.id !== toast.card.id), toast])

  /** Move a card to the end of another column (mark done / restore). */
  const handleSetStatus = (id: string, status: Status) => {
    const card = cards.find((c) => c.id === id)
    if (!card) return
    applyMove(id, status, endOf(status))
    offerUndo({ id: crypto.randomUUID(), kind: 'move', card, to: status })
    announce(`${card.title} moved to ${columnLabel(status)}. ${UNDO_HINT}`)
    focusNext.current = { cardId: id, column: card.status }
  }

  const handleDelete = (id: string) => {
    const card = cards.find((c) => c.id === id)
    if (!card) return
    setCards((prev) => prev.filter((c) => c.id !== id))
    save({ cardId: id, touches: ['exists'], run: () => deleteCard(id) })
    offerUndo({ id: crypto.randomUUID(), kind: 'delete', card })
    announce(`Deleted ${card.title}. ${UNDO_HINT}`)
    focusNext.current = { cardId: neighborOf(card), column: card.status }
    setModal(null)
  }

  /** False once the action has been reverted (e.g. it failed to save), so its toast is hidden. */
  const stillApplies = (toast: UndoToast) => {
    const current = cards.find((c) => c.id === toast.card.id)
    return toast.kind === 'delete' ? !current : current?.status === toast.to
  }

  const handleUndo = (toast: UndoToast) => {
    const current = cards.find((c) => c.id === toast.card.id)
    if (toast.kind === 'delete') {
      if (!current) addCard(toast.card)
    } else if (current?.status === toast.to) {
      // Skipped if the card has been moved again since.
      applyMove(toast.card.id, toast.card.status, toast.card.position)
    }
    announce(`Undone. ${toast.card.title} is back in ${columnLabel(toast.card.status)}`)
    focusNext.current = { cardId: toast.card.id, column: toast.card.status }
    dismissToast(toast.id)
  }

  const handleDismiss = (toast: UndoToast) => {
    focusNext.current = { cardId: toast.kind === 'move' ? toast.card.id : undefined, column: toast.card.status }
    dismissToast(toast.id)
  }

  /** Move a card one place within its column. */
  const handleStep = (id: string, step: -1 | 1) => {
    const card = cards.find((c) => c.id === id)
    if (!card) return
    const column = columnOf(card.status)
    const index = column.findIndex((c) => c.id === id) + step
    applyMove(id, card.status, positionAt(column.filter((c) => c.id !== id), index))
  }

  const handleDrop = (status: Status, beforeId: string | null) => {
    const id = draggingId
    setDraggingId(null)
    if (!id || id === beforeId) return
    const card = cards.find((c) => c.id === id)
    if (!card) return

    // The Archive and sorted columns have a fixed order, so only a change of column matters there.
    if (status === 'done' || sort !== 'manual') {
      if (card.status === status) return
      applyMove(id, status, endOf(status))
    } else {
      const others = columnOf(status).filter((c) => c.id !== id)
      const index = beforeId ? others.findIndex((c) => c.id === beforeId) : -1
      applyMove(id, status, positionAt(others, index === -1 ? others.length : index))
    }
    announce(`${card.title} moved to ${columnLabel(status)}`)
  }

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <div className={styles.main}>
          <div className={styles.columns}>
            {COLUMNS.map((col) => (
              <div key={col.id} className={styles.placeholder}>
                <Skeleton />
                <Skeleton />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!board) {
    return (
      <div className={styles.status}>
        {error ? (
          <>
            <Alert tone="error">This board couldn’t be loaded. {error}</Alert>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </>
        ) : (
          <p>This board doesn’t exist or you don’t have access to it.</p>
        )}
        <a className={styles.back} href={dashboardHref}>
          Back to boards
        </a>
      </div>
    )
  }

  const visible = cards.filter((c) => matchesFilter(c, filter))
  const open = cards.filter((c) => c.status !== 'done').length
  const overdue = cards.filter(isOverdue).length
  const undoable = toasts.filter(stillApplies).slice(-VISIBLE_TOASTS)

  const editing = modal?.mode === 'edit' ? cards.find((c) => c.id === modal.card.id) : undefined
  const editingColumn = editing ? columnOf(editing.status) : []

  return (
    // Extra space at the bottom keeps undo toasts from covering the last cards.
    <div className={cx(styles.page, undoable.length > 0 && styles.withToasts)}>
      <SubNavbar title={board.name} detail={`${open} open${overdue ? ` · ${overdue} overdue` : ''}`} />

      <main className={styles.main}>
        {error && (
          <div className={styles.alert}>
            <Alert tone="error">{error}</Alert>
          </div>
        )}
        {failures.length > 0 && (
          <div className={styles.alert}>
            <Alert tone="error">
              {failures.length === 1 ? 'A change wasn’t saved.' : `${failures.length} changes weren’t saved.`}{' '}
              {failures[failures.length - 1].message}
              <span className={styles.alertActions}>
                <Button variant="link" onClick={() => void retry()}>
                  Retry
                </Button>
                <Button variant="link" onClick={dismiss}>
                  Dismiss
                </Button>
              </span>
            </Alert>
          </div>
        )}
        {retrying && <p className={styles.saving}>Saving…</p>}
        <div className={styles.toolbar}>
          <FilterBar
            filter={filter}
            shown={visible.length}
            total={cards.length}
            sort={sort}
            onChange={(next) => changeView({ filter: next })}
            onSortChange={(next) => changeView({ sort: next })}
          />
          <Button variant="ghost" onClick={() => downloadBoard(board.name, cards)}>
            Download backup
          </Button>
        </div>
        <div className={styles.columns}>
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              cards={sortColumn(
                visible.filter((c) => c.status === col.id),
                sort,
                col.id === 'done',
              )}
              reorderable={col.id !== 'done' && sort === 'manual'}
              collapsed={col.id === 'done' && archiveCollapsed}
              onToggleCollapsed={col.id === 'done' ? () => changeView({ archiveCollapsed: !archiveCollapsed }) : undefined}
              total={cards.filter((c) => c.status === col.id).length}
              filtering={isFiltering(filter)}
              draggingId={draggingId}
              onAdd={(status) => setModal({ mode: 'create', status })}
              onEdit={(card) => setModal({ mode: 'edit', card })}
              onRename={handleRename}
              onSetStatus={handleSetStatus}
              onDragStart={setDraggingId}
              onDragEnd={() => setDraggingId(null)}
              onDrop={handleDrop}
            />
          ))}
        </div>
      </main>

      <ToastRegion>
        {undoable.map((t) => (
          <Toast
            key={t.id}
            message={`${t.kind === 'delete' ? 'Deleted' : t.to === 'done' ? 'Archived' : 'Restored'} “${t.card.title}”`}
            onUndo={() => handleUndo(t)}
            onDismiss={() => handleDismiss(t)}
          />
        ))}
      </ToastRegion>

      {modal && (
        <CardModal
          card={modal.mode === 'edit' ? modal.card : null}
          initialStatus={modal.mode === 'edit' ? modal.card.status : modal.status}
          onSave={handleSave}
          onDelete={handleDelete}
          order={
            editing && {
              index: editingColumn.findIndex((c) => c.id === editing.id),
              count: editingColumn.length,
              sortedByHand: sort === 'manual',
              move: (step) => handleStep(editing.id, step),
            }
          }
          onClose={closeModal}
        />
      )}
    </div>
  )
}
