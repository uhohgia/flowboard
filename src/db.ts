import type { BoardFile } from './lib/transfer'
import { supabase } from './supabase'
import type { Board, CardData, CardInput, Priority, Status } from './types'

interface BoardRow {
  id: string
  name: string
  created_at: string
}

interface CardRow {
  id: string
  board_id: string
  title: string
  description: string
  priority: Priority
  due_date: string
  status: Status
  position: number
}

const BOARD_COLS = 'id, name, created_at'
const CARD_COLS = 'id, board_id, title, description, priority, due_date, status, position'

const boardFromRow = (r: BoardRow): Board => ({ id: r.id, name: r.name, createdAt: r.created_at })

const cardFromRow = (r: CardRow): CardData => ({
  id: r.id,
  boardId: r.board_id,
  title: r.title,
  description: r.description,
  priority: r.priority,
  dueDate: r.due_date,
  status: r.status,
  position: r.position,
})

const cardToRow = (c: CardData): CardRow => ({
  id: c.id,
  board_id: c.boardId,
  title: c.title,
  description: c.description,
  priority: c.priority,
  due_date: c.dueDate,
  status: c.status,
  position: c.position,
})

function check(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

// ── Boards ────────────────────────────────────────────────

export async function fetchBoards(): Promise<Board[]> {
  const { data, error } = await supabase.from('boards').select(BOARD_COLS).order('created_at', { ascending: false })
  check(error)
  return (data as BoardRow[]).map(boardFromRow)
}

/** Returns null when the board doesn't exist or isn't visible to the current user. */
export async function fetchBoard(id: string): Promise<Board | null> {
  const { data, error } = await supabase.from('boards').select(BOARD_COLS).eq('id', id).maybeSingle()
  check(error)
  return data ? boardFromRow(data as BoardRow) : null
}

export async function createBoard(name: string): Promise<Board> {
  const { data, error } = await supabase.from('boards').insert({ name }).select(BOARD_COLS).single()
  check(error)
  return boardFromRow(data as BoardRow)
}

/** Create a new board from an exported file. Existing boards are never changed. */
export async function importBoard(file: BoardFile): Promise<Board> {
  const board = await createBoard(file.name)
  if (file.cards.length === 0) return board
  const rows = file.cards.map((c) => cardToRow({ ...c, id: crypto.randomUUID(), boardId: board.id }))
  const { error } = await supabase.from('cards').insert(rows)
  if (error) {
    await supabase.from('boards').delete().eq('id', board.id) // don't leave a half-imported board behind
    throw new Error(error.message)
  }
  return board
}

export type CardSummary = Pick<CardData, 'boardId' | 'status' | 'dueDate'>

/** Just enough of every card to count them per board. */
export async function fetchCardSummaries(): Promise<CardSummary[]> {
  const all: CardSummary[] = []
  const page = 1000 // the server returns at most this many rows per request
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase
      .from('cards')
      .select('board_id, status, due_date')
      .order('id')
      .range(from, from + page - 1)
    check(error)
    const rows = data as Pick<CardRow, 'board_id' | 'status' | 'due_date'>[]
    all.push(...rows.map((r) => ({ boardId: r.board_id, status: r.status, dueDate: r.due_date })))
    if (rows.length < page) return all
  }
}

// ── Cards ─────────────────────────────────────────────────

export async function fetchCards(boardId: string): Promise<CardData[]> {
  const { data, error } = await supabase
    .from('cards')
    .select(CARD_COLS)
    .eq('board_id', boardId)
    .order('position', { ascending: true })
  check(error)
  return (data as CardRow[]).map(cardFromRow)
}

/** Insert a card (also used to restore a deleted card with its original id). */
export async function insertCard(card: CardData): Promise<void> {
  const { error } = await supabase.from('cards').insert(cardToRow(card))
  check(error)
}

export async function updateCardFields(
  id: string,
  input: CardInput,
  move?: { status: Status; position: number },
): Promise<void> {
  const { error } = await supabase
    .from('cards')
    .update({
      title: input.title,
      description: input.description,
      priority: input.priority,
      due_date: input.dueDate,
      ...move,
    })
    .eq('id', id)
  check(error)
}

export async function updateCardTitle(id: string, title: string): Promise<void> {
  const { error } = await supabase.from('cards').update({ title }).eq('id', id)
  check(error)
}

export async function moveCard(id: string, status: Status, position: number): Promise<void> {
  const { error } = await supabase.from('cards').update({ status, position }).eq('id', id)
  check(error)
}

export async function deleteCard(id: string): Promise<void> {
  const { error } = await supabase.from('cards').delete().eq('id', id)
  check(error)
}
