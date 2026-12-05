import { PRIORITIES, type CardData } from '../types'

export const SORTS = [
  { id: 'manual', label: 'My order' },
  { id: 'due', label: 'Due date' },
  { id: 'priority', label: 'Priority' },
] as const

export type Sort = (typeof SORTS)[number]['id']

/** The Archive always lists the most recently added first; the other columns follow the chosen sort. */
export function sortColumn(cards: CardData[], sort: Sort, isArchive: boolean): CardData[] {
  return [...cards].sort((a, b) => {
    if (isArchive) return b.position - a.position
    let order = 0
    if (sort === 'due') order = (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
    if (sort === 'priority') order = PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority)
    return order || a.position - b.position
  })
}
