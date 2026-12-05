import { COLUMNS, PRIORITIES, type CardData } from '../types'

export type ImportedCard = Omit<CardData, 'id' | 'boardId'>

export interface BoardFile {
  name: string
  cards: ImportedCard[]
}

const APP = 'flowboard'
const VERSION = 1

export function serializeBoard(name: string, cards: CardData[]): string {
  return JSON.stringify(
    {
      app: APP,
      version: VERSION,
      name,
      cards: cards.map(({ title, description, priority, dueDate, status, position }) => ({
        title,
        description,
        priority,
        dueDate,
        status,
        position,
      })),
    },
    null,
    2,
  )
}

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
}

function isText(value: unknown, min: number, max: number): value is string {
  return typeof value === 'string' && value.trim().length >= min && value.length <= max
}

function parseCard(raw: unknown, index: number): ImportedCard {
  const c = (raw ?? {}) as Record<string, unknown>
  const fail = (field: string) => new BackupFileError(`Card ${index + 1} has a missing or invalid ${field}.`)
  const priority = PRIORITIES.find((p) => p === c.priority)
  const status = COLUMNS.find((col) => col.id === c.status)?.id
  if (!isText(c.title, 1, 120)) throw fail('title')
  if (!isText(c.description, 0, 2000)) throw fail('description')
  if (!priority) throw fail('priority')
  if (!isDate(c.dueDate)) throw fail('due date')
  if (!status) throw fail('status')
  if (typeof c.position !== 'number' || !Number.isFinite(c.position)) throw fail('position')
  return { title: c.title, description: c.description, priority, dueDate: c.dueDate, status, position: c.position }
}

export class BackupFileError extends Error {}

/** Parse and validate a backup file. Throws an Error with a message fit to show the user. */
export function parseBoardFile(text: string): BoardFile {
  let data: Record<string, unknown> | null
  try {
    data = JSON.parse(text) as Record<string, unknown> | null
  } catch {
    throw new BackupFileError('That file isn’t valid JSON.')
  }
  if (data?.app !== APP || data.version !== VERSION || !Array.isArray(data.cards)) {
    throw new BackupFileError('That file isn’t a FlowBoard backup.')
  }
  if (!isText(data.name, 1, 80)) throw new BackupFileError('The board name is missing or too long.')
  return { name: data.name, cards: data.cards.map(parseCard) }
}

/** Save text to the user's Downloads folder as a `.json` file. */
export function downloadBoard(name: string, cards: CardData[]): void {
  const url = URL.createObjectURL(new Blob([serializeBoard(name, cards)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board'}.flowboard.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
