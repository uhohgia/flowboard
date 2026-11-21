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
  onAdd: (status: Status) => void
  onEdit: (card: CardData) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDrop: (status: Status, beforeId: string | null) => void
}

export function Column({ id, label, cards, draggingId, onAdd, onEdit, onDragStart, onDragEnd, onDrop }: Props) {
  const [over, setOver] = useState(false)

  const handleDragOver = (e: DragEvent) => {
    if (!draggingId) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setOver(true)
  }

  return (
    <section
      className={cx(styles.column, over && styles.over)}
      aria-label={label}
      onDragOver={handleDragOver}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onDrop(id, null)
      }}
      data-testid={`column-${id}`}
    >
      <header className={styles.header}>
        <h2 className={styles.heading}>{label}</h2>
        <span className={styles.count} aria-label={`${cards.length} cards`}>
          {cards.length}
        </span>
      </header>

      <div className={styles.body}>
        {cards.map((card) => (
          <Card
            key={card.id}
            card={card}
            isDragging={draggingId === card.id}
            onEdit={onEdit}
            onDragStart={onDragStart}
            onDragEnd={() => {
              setOver(false)
              onDragEnd()
            }}
            onDropOnCard={(targetId) => {
              setOver(false)
              onDrop(id, targetId)
            }}
          />
        ))}
        {cards.length === 0 && <EmptyState icon={upload24}>Drop a card here or add one below</EmptyState>}
      </div>

      <Button variant="subtle" icon={plus16} onClick={() => onAdd(id)}>
        Add card
      </Button>
    </section>
  )
}
