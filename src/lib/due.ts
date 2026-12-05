import type { CardData } from '../types'
import { formatDateOnly, todayIso } from './format'

export type DueState = 'overdue' | 'soon' | 'later'

/** Cards due within this many days are flagged as coming up. */
const SOON_DAYS = 3

type Due = Pick<CardData, 'status' | 'dueDate'>

function daysUntil(date: string): number {
  return Math.round((Date.parse(date) - Date.parse(todayIso())) / 86_400_000)
}

export function isOverdue(card: Due): boolean {
  return card.status !== 'done' && !!card.dueDate && card.dueDate < todayIso()
}

export function describeDue(card: Due): { state: DueState; label: string } {
  const date = formatDateOnly(card.dueDate)
  if (card.status === 'done') return { state: 'later', label: date }
  const days = daysUntil(card.dueDate)
  if (days < 0) return { state: 'overdue', label: `Overdue · ${date}` }
  if (days === 0) return { state: 'soon', label: 'Due today' }
  if (days === 1) return { state: 'soon', label: 'Due tomorrow' }
  if (days <= SOON_DAYS) return { state: 'soon', label: `Due ${date}` }
  return { state: 'later', label: date }
}
