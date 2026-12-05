import type { Board, CardData } from '../types'
import { VIEW_PREFIX } from './viewPrefs'

// A copy of each opened board, so it appears immediately after a refresh (or when the server
// can't be reached). Supabase stays the source of truth and overwrites it on every load.
const PREFIX = 'flowboard:board:'

export interface CachedBoard {
  board: Board
  cards: CardData[]
}

// Storage can throw (private windows, blocked site data, full quota), so every access is guarded.

export function readBoardCache(id: string): CachedBoard | null {
  try {
    const data = JSON.parse(localStorage.getItem(PREFIX + id) ?? 'null') as CachedBoard | null
    return data?.board?.id === id && Array.isArray(data.cards) ? data : null
  } catch {
    return null
  }
}

export function writeBoardCache(data: CachedBoard): void {
  try {
    localStorage.setItem(PREFIX + data.board.id, JSON.stringify(data))
  } catch {
    // The cache is optional.
  }
}

export function removeBoardCache(id: string): void {
  try {
    localStorage.removeItem(PREFIX + id)
  } catch {
    // The cache is optional.
  }
}

const OWNER_KEY = 'flowboard:owner'

/**
 * Call whenever the signed-in user is known, before showing anything. Saved data is erased when
 * nobody is signed in (signed out, expired session) or when a different account takes over.
 */
export function claimBoardCache(userId: string | null): void {
  try {
    if (userId && localStorage.getItem(OWNER_KEY) === userId) return
    clearBoardCache()
    if (userId) localStorage.setItem(OWNER_KEY, userId)
    else localStorage.removeItem(OWNER_KEY)
  } catch {
    // The cache is optional.
  }
}

/** Called so the next person using this browser can't see saved boards. */
export function clearBoardCache(): void {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX) || key.startsWith(VIEW_PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // The cache is optional.
  }
}
