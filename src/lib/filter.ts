import type { CardData, Priority } from '../types'
import { todayIso } from './format'

export interface CardFilter {
  query: string
  priority: Priority | 'all'
  overdueOnly: boolean
}

export const NO_FILTER: CardFilter = { query: '', priority: 'all', overdueOnly: false }

export function isOverdue(card: CardData): boolean {
  return card.status !== 'done' && !!card.dueDate && card.dueDate < todayIso()
}

export function isFiltering(f: CardFilter): boolean {
  return f.query.trim() !== '' || f.priority !== 'all' || f.overdueOnly
}

/** Every word in the query must appear in the title or description (case-insensitive). */
export function matchesFilter(card: CardData, f: CardFilter): boolean {
  if (f.priority !== 'all' && card.priority !== f.priority) return false
  if (f.overdueOnly && !isOverdue(card)) return false
  const text = `${card.title} ${card.description}`.toLowerCase()
  return f.query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
