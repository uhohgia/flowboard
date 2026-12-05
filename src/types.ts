export type Status = 'todo' | 'in-progress' | 'done'
export type Priority = 'High' | 'Medium' | 'Low'

export interface Board {
  id: string
  name: string
  createdAt: string // ISO timestamp
}

export interface CardData {
  id: string
  boardId: string
  title: string
  description: string
  priority: Priority
  dueDate: string // YYYY-MM-DD
  status: Status
  /** Sort order within a column (ascending). */
  position: number
}

export type CardInput = Pick<CardData, 'title' | 'description' | 'priority' | 'dueDate'>

export const COLUMNS: { id: Status; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'done', label: 'Archive' }, // cards marked done live here
]

export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low']
