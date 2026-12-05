import { useState, type DragEvent } from 'react'
import type { CardData, Status } from '../types'
import { upload24, plus16 } from '../assets/icons'
import { cx } from '../lib/cx'
import { Card } from './Card'
import { Button, EmptyState } from './ui'
import styles from './Column.module.css'

interface Props {
  id: Status
  label: string
  cards: CardData[]
  draggingId: string | null
  /** Number of cards in this column before filtering. */
  total: number
  filtering: boolean
  /** Whether cards can be dropped at a chosen spot (not when the column has a fixed order). */
  reorderable: boolean
  collapsed?: boolean
  /** Provide to let the column be collapsed. */
  onToggleCollapsed?: () => void
  onAdd: (status: Status) => void
  onEdit: (card: CardData) => void
  onRename: (id: string, title: string) => void
  onSetStatus: (id: string, status: Status) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDrop: (status: Status, beforeId: string | null) => void
}

/** The first card whose middle is below the pointer, or null for the end of the column. */
function cardBelow(column: HTMLElement, pointerY: number, draggingId: string): string | null {
  for (const el of column.querySelectorAll<HTMLElement>('[data-card-id]')) {
    if (el.dataset.cardId === draggingId) continue
    const box = el.getBoundingClientRect()
    if (pointerY < box.top + box.height / 2) return el.dataset.cardId ?? null
  }
  return null
}

export function Column(props: Props) {
  const { id, label, cards, draggingId, total, filtering, reorderable, collapsed, onToggleCollapsed } = props
  // undefined: nothing is being dragged over this column. null: it would land at the end.
  const [target, setTarget] = useState<string | null | undefined>(undefined)
  const over = draggingId !== null && target !== undefined
  const isArchive = id === 'done'
  const showEndLine = over && reorderable && target === null && cards.some((c) => c.id !== draggingId)

  const targetAt = (e: DragEvent<HTMLElement>) =>
    reorderable && draggingId ? cardBelow(e.currentTarget, e.clientY, draggingId) : null

  return (
    <section
      className={cx(styles.column, over && styles.over, collapsed && styles.collapsed)}
      aria-label={label}
      onDragOver={(e) => {
        if (!draggingId) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setTarget(targetAt(e))
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setTarget(undefined)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setTarget(undefined)
        props.onDrop(id, targetAt(e))
      }}
      data-testid={`column-${id}`}
    >
      <header className={styles.header}>
        <h2 className={styles.heading}>{label}</h2>
        <div className={styles.tools}>
          {onToggleCollapsed && (
            <Button variant="link" aria-expanded={!collapsed} onClick={onToggleCollapsed}>
              {collapsed ? 'Show' : 'Hide'}
            </Button>
          )}
          <span className={styles.count} aria-label={filtering ? `${cards.length} of ${total} cards` : `${total} cards`}>
            {filtering ? `${cards.length} of ${total}` : total}
          </span>
        </div>
      </header>

      {!collapsed && (
        <div className={styles.body}>
          {cards.map((card) => (
            <Card
              key={card.id}
              card={card}
              isDragging={draggingId === card.id}
              dropAbove={over && target === card.id}
              onEdit={props.onEdit}
              onRename={props.onRename}
              onSetStatus={props.onSetStatus}
              onDragStart={props.onDragStart}
              onDragEnd={() => {
                setTarget(undefined)
                props.onDragEnd()
              }}
            />
          ))}
          {showEndLine && <div className={styles.endLine} data-testid="drop-end" />}
          {cards.length === 0 && (
            <EmptyState icon={upload24}>
              {filtering ? 'No matching cards' : isArchive ? 'Cards marked done land here' : 'Drop a card here or add one below'}
            </EmptyState>
          )}
        </div>
      )}

      {!isArchive && (
        <Button variant="subtle" icon={plus16} data-add-card onClick={() => props.onAdd(id)}>
          Add card
        </Button>
      )}
    </section>
  )
}
