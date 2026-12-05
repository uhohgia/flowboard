import { PRIORITIES } from '../types'
import { NO_FILTER, type CardFilter } from './filter'
import { SORTS, type Sort } from './sort'

export const VIEW_PREFIX = 'flowboard:view:'

export interface ViewPrefs {
  filter: CardFilter
  sort: Sort
  archiveCollapsed: boolean
}

const DEFAULTS: ViewPrefs = { filter: NO_FILTER, sort: 'manual', archiveCollapsed: false }

/** How this browser last viewed a board. Anything missing or unreadable falls back to the default. */
export function readViewPrefs(boardId: string): ViewPrefs {
  try {
    const data = JSON.parse(localStorage.getItem(VIEW_PREFIX + boardId) ?? 'null') as Partial<ViewPrefs> | null
    if (!data) return DEFAULTS
    const f: Partial<CardFilter> = data.filter ?? {}
    return {
      filter: {
        query: typeof f.query === 'string' ? f.query : '',
        priority: PRIORITIES.find((p) => p === f.priority) ?? 'all',
        overdueOnly: f.overdueOnly === true,
      },
      sort: SORTS.find((s) => s.id === data.sort)?.id ?? 'manual',
      archiveCollapsed: data.archiveCollapsed === true,
    }
  } catch {
    return DEFAULTS
  }
}

export function writeViewPrefs(boardId: string, prefs: ViewPrefs): void {
  try {
    localStorage.setItem(VIEW_PREFIX + boardId, JSON.stringify(prefs))
  } catch {
    // Remembering the view is optional.
  }
}
