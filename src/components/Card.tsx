import { useState, type DragEvent } from 'react'
import type { CardData, Status } from '../types'
import { cx } from '../lib/cx'
import { describeDue } from '../lib/due'
import { CardTitle } from './CardTitle'
import { Badge } from './ui'
import styles from './Card.module.css'

interface Props {
  card: CardData
  isDragging: boolean
  /** A dragged card would land just above this one. */
  dropAbove: boolean
  onEdit: (card: CardData) => void
  onRename: (id: string, title: string) => void
  onSetStatus: (id: string, status: Status) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
}

export function Card({ card, isDragging, dropAbove, onEdit, onRename, onSetStatus, onDragStart, onDragEnd }: Props) {
  const [renaming, setRenaming] = useState(false)

  const handleDragStart = (e: DragEvent) => {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', card.id)
    onDragStart(card.id)
  }

  const due = card.dueDate ? describeDue(card) : null
  const overdue = due?.state === 'overdue'
  const archived = card.status === 'done'

  return (
    <article
      className={cx(styles.card, overdue && styles.overdueCard, isDragging && styles.dragging, dropAbove && styles.dropAbove)}
      draggable={!renaming} // so the mouse can select text in the title input
      aria-label={card.title}
      onClick={() => onEdit(card)} // a mouse shortcut; the Edit button does the same
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      data-card-id={card.id}
      data-testid={`card-${card.id}`}
    >
      <div className={styles.header}>
        <CardTitle
          title={card.title}
          editing={renaming}
          onEditingChange={setRenaming}
          onRename={(title) => onRename(card.id, title)}
        />
        <button
          type="button"
          className={styles.action}
          aria-label={`Edit ${card.title}`}
          data-card-edit
          onClick={(e) => {
            e.stopPropagation()
            onEdit(card)
          }}
        >
          Edit
        </button>
        <button
          type="button"
          className={styles.action}
          aria-label={archived ? `Restore ${card.title} to To Do` : `Mark ${card.title} as done`}
          onClick={(e) => {
            e.stopPropagation()
            onSetStatus(card.id, archived ? 'todo' : 'done')
          }}
        >
          {archived ? 'Restore' : '✓ Done'}
        </button>
      </div>
      {card.description && <p className={styles.description}>{card.description}</p>}
      <div className={styles.meta}>
        <Badge tone={card.priority.toLowerCase() as 'high' | 'medium' | 'low'}>{card.priority}</Badge>
        {due && <span className={cx(styles.due, styles[due.state])}>{due.label}</span>}
      </div>
    </article>
  )
}
