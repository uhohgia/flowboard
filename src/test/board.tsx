import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { expect, vi } from 'vitest'
import { BoardView } from '../components/BoardView'
import type { Status } from '../types'
import { db } from './fakeSupabase'

export const BOARD = { id: 'b1', name: 'Test board', created_at: '2026-01-01T00:00:00Z' }

export function cardRow(id: string, title: string, over: Record<string, unknown> = {}) {
  return {
    id,
    board_id: BOARD.id,
    title,
    description: '',
    priority: 'Medium',
    due_date: '2099-01-01',
    status: 'todo',
    position: Number(id) * 1000,
    ...over,
  }
}

export const threeCards = () => [cardRow('1', 'Alpha'), cardRow('2', 'Bravo'), cardRow('3', 'Charlie')]

export async function renderBoard(cards: Record<string, unknown>[] = threeCards()) {
  db.seed({ boards: [BOARD], cards })
  const user = userEvent.setup()
  const view = render(
    <StrictMode>
      <BoardView boardId={BOARD.id} />
    </StrictMode>,
  )
  await screen.findByRole('heading', { level: 1, name: BOARD.name })
  return { user, ...view }
}

export const column = (status: Status) => screen.getByTestId(`column-${status}`)

export const titles = (status: Status) =>
  within(column(status))
    .queryAllByRole('article')
    .map((card) => card.getAttribute('aria-label'))

export const button = (name: string | RegExp) => screen.getByRole('button', { name })

export const announced = (message: string) =>
  waitFor(() => expect(document.querySelector('[data-announcer]')).toHaveTextContent(message))

/** Drag a card onto a column. `before` is the title of the card it should land above. */
export function drag(title: string, to: Status, before?: string) {
  const dataTransfer = { setData: vi.fn(), effectAllowed: '', dropEffect: '' }
  const target = column(to)
  // jsdom has no layout, so give the cards in the target column positions.
  const cards = within(target).queryAllByRole('article')
  cards.forEach((card, i) => {
    card.getBoundingClientRect = () => ({ top: i * 100, height: 80 }) as DOMRect
  })
  const index = cards.findIndex((card) => card.getAttribute('aria-label') === before)
  const clientY = index === -1 ? 10_000 : index * 100 + 1

  const source = screen.getByRole('article', { name: title })
  fireEvent.dragStart(source, { dataTransfer })
  const at = (type: 'dragOver' | 'drop') => {
    const event = createEvent[type](target, { dataTransfer })
    Object.defineProperty(event, 'clientY', { value: clientY })
    fireEvent(target, event)
  }
  at('dragOver')
  return { drop: () => at('drop') }
}
