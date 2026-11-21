import type { DragEvent, KeyboardEvent } from 'react'
import type { CardData } from '../types'
import { cx } from '../lib/cx'
import { formatDateOnly, todayIso } from '../lib/format'
import { Badge } from './ui'
import styles from './Card.module.css'

interface Props {
  card: CardData
  isDragging: boolean
  onEdit: (card: CardData) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDropOnCard: (targetId: string) => void
}

function isOverdue(card: CardData): boolean {
  return card.status !== 'done' && !!card.dueDate && card.dueDate < todayIso()
}

export function Card({ card, isDragging, onEdit, onDragStart, onDragEnd, onDropOnCard }: Props) {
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

  return (
    <article
      className={cx(styles.card, isDragging && styles.dragging)}
      draggable
      tabIndex={0}
      aria-label={`Edit ${card.title}`}
      onClick={() => onEdit(card)}
      onKeyDown={handleKeyDown}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      data-testid={`card-${card.id}`}
    >
      <h3 className={styles.title}>{card.title}</h3>
      <div className={styles.meta}>
        <Badge tone={card.priority.toLowerCase() as 'high' | 'medium' | 'low'}>{card.priority}</Badge>
        {card.dueDate && (
          <span className={cx(styles.due, isOverdue(card) && styles.overdue)}>{formatDateOnly(card.dueDate)}</span>
        )}
      </div>
    </article>
  )
}
