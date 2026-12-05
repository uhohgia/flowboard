import { useState, type DragEvent, type KeyboardEvent } from 'react'
import type { CardData, Status } from '../types'
import { cx } from '../lib/cx'
import { isOverdue } from '../lib/filter'
import { formatDateOnly } from '../lib/format'
import { CardTitle } from './CardTitle'
import { Badge } from './ui'
import styles from './Card.module.css'

interface Props {
  card: CardData
  isDragging: boolean
  onEdit: (card: CardData) => void
  onRename: (id: string, title: string) => void
  onSetStatus: (id: string, status: Status) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDropOnCard: (targetId: string) => void
}

export function Card({ card, isDragging, onEdit, onRename, onSetStatus, onDragStart, onDragEnd, onDropOnCard }: Props) {
  const [renaming, setRenaming] = useState(false)

  const handleDragStart = (e: DragEvent) => {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', card.id)
    onDragStart(card.id)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onDropOnCard(card.id)
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      onEdit(card)
    }
  }

  const overdue = isOverdue(card)
  const archived = card.status === 'done'

  return (
    <article
      className={cx(styles.card, overdue && styles.overdueCard, isDragging && styles.dragging)}
      draggable={!renaming} // so the mouse can select text in the title input
      tabIndex={0}
      aria-label={`Edit ${card.title}${overdue ? ' (overdue)' : ''}`}
      onClick={() => onEdit(card)}
      onKeyDown={handleKeyDown}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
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
          aria-label={archived ? `Restore ${card.title} to To Do` : `Mark ${card.title} as done`}
          onClick={(e) => {
            e.stopPropagation()
            onSetStatus(card.id, archived ? 'todo' : 'done')
          }}
        >
          {archived ? 'Restore' : '✓ Done'}
        </button>
      </div>
      <div className={styles.meta}>
        <Badge tone={card.priority.toLowerCase() as 'high' | 'medium' | 'low'}>{card.priority}</Badge>
        {card.dueDate && (
          <span className={cx(styles.due, overdue && styles.overdue)}>
            {overdue && 'Overdue · '}
            {formatDateOnly(card.dueDate)}
          </span>
        )}
      </div>
    </article>
  )
}
