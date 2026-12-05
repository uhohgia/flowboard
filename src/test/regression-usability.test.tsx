// Regression tests for the fixes from the usability review.
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dashboard } from '../components/Dashboard'
import { importBoard } from '../db'
import { describeDue, isOverdue } from '../lib/due'
import { matchesFilter, NO_FILTER } from '../lib/filter'
import { parseBoardFile, serializeBoard } from '../lib/transfer'
import type { CardData } from '../types'
import { BOARD, button, cardRow, column, drag, renderBoard, threeCards, titles } from './board'
import { db } from './fakeSupabase'

const card: CardData = {
  id: '1',
  boardId: 'b1',
  title: 'Write report',
  description: 'Quarterly numbers',
  priority: 'High',
  dueDate: '2099-01-01',
  status: 'todo',
  position: 1000,
}

describe('failures are visible and recoverable', () => {
  it('keeps a failed save on screen after reloading, and Retry saves it', async () => {
    const { user } = await renderBoard()
    db.failNext('cards', 'update')
    await user.click(button('Mark Alpha as done'))

    expect(await screen.findByRole('alert')).toHaveTextContent('A change wasn’t saved. Check your internet connection')
    await waitFor(() => expect(titles('todo')).toContain('Alpha')) // shows what was really saved
    expect(screen.queryByRole('button', { name: /^Undo:/ })).not.toBeInTheDocument()

    await user.click(button('Retry'))
    await waitFor(() => expect(db.card('1')?.status).toBe('done'))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('does not show raw server errors', async () => {
    const { user } = await renderBoard()
    db.failNext('cards', 'update', 'violates check constraint "cards_title_not_blank"')
    await user.click(button('Mark Alpha as done'))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong')
    expect(alert).not.toHaveTextContent('constraint')
  })

  it('offers Retry, not an empty list, when boards fail to load', async () => {
    db.seed({ boards: [BOARD] })
    db.failNext('boards', 'select')
    const user = userEvent.setup()
    render(<Dashboard />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Your boards couldn’t be loaded')
    expect(screen.queryByText(/No boards yet/)).not.toBeInTheDocument()
    await user.click(button('Retry'))
    expect(await screen.findByRole('link', { name: /Test board/ })).toBeInTheDocument()
  })

  it('shows the saved copy of a board when the server cannot be reached', async () => {
    const first = await renderBoard()
    first.unmount()
    db.failNext('boards', 'select')
    const { BoardView } = await import('../components/BoardView')
    render(<BoardView boardId="b1" />)
    expect(screen.getByRole('article', { name: 'Alpha' })).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('copy saved in this browser')
  })
})

describe('board names', () => {
  it('cannot be only spaces', async () => {
    const user = userEvent.setup()
    render(<Dashboard />)
    await user.click(button('New Board'))
    await user.type(screen.getByLabelText('Board name'), '   {Enter}')
    expect(button('Create')).toBeDisabled()
    expect(db.writes).toEqual([])
  })
})

describe('unsaved changes', () => {
  it.each(['{Escape}', 'close button'])('asks before discarding on %s', async (how) => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { user } = await renderBoard()
    await user.click(button('Edit Alpha'))
    await user.type(screen.getByLabelText('Name'), ' changed')
    const close = () => (how === '{Escape}' ? user.keyboard(how) : user.click(button('Close')))

    await close()
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    confirm.mockReturnValue(true)
    await close()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(db.writes).toEqual([])
  })

  it('closes an untouched form without asking', async () => {
    const confirm = vi.spyOn(window, 'confirm')
    const { user } = await renderBoard()
    await user.click(button('Edit Alpha'))
    await user.keyboard('{Escape}')
    expect(confirm).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('undo', () => {
  it('returns a done card to its previous column and place', async () => {
    const { user } = await renderBoard([
      cardRow('1', 'Alpha', { status: 'in-progress' }),
      cardRow('2', 'Bravo', { status: 'in-progress' }),
    ])
    await user.click(button('Mark Alpha as done'))
    await user.click(button(/^Undo: Archived/))
    expect(titles('in-progress')).toEqual(['Alpha', 'Bravo'])
    await waitFor(() => expect(db.card('1')).toMatchObject({ status: 'in-progress', position: 1000 }))
  })
})

describe('board view', () => {
  it('marks where a dragged card will land', async () => {
    await renderBoard()
    const dragging = drag('Charlie', 'todo', 'Alpha')
    expect(screen.getByRole('article', { name: 'Alpha' }).className).toMatch(/dropAbove/)
    dragging.drop()
  })

  it('lists the newest archived card first and can collapse the Archive', async () => {
    const { user } = await renderBoard([cardRow('1', 'Older', { status: 'done' }), cardRow('2', 'Newer', { status: 'done' })])
    expect(titles('done')).toEqual(['Newer', 'Older'])
    await user.click(within(column('done')).getByRole('button', { name: 'Hide' }))
    expect(titles('done')).toEqual([])
    expect(within(column('done')).getByRole('button', { name: 'Show' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('remembers filters and sorting after a reload', async () => {
    const first = await renderBoard()
    await first.user.type(screen.getByLabelText('Search cards'), 'bra')
    await first.user.selectOptions(screen.getByLabelText('Sort cards'), 'priority')
    first.unmount()
    await renderBoard()
    expect(screen.getByLabelText('Search cards')).toHaveValue('bra')
    expect(screen.getByLabelText('Sort cards')).toHaveValue('priority')
    expect(titles('todo')).toEqual(['Bravo'])
  })

  it('shows open and overdue counts, and the board name in the tab title', async () => {
    await renderBoard([...threeCards(), cardRow('4', 'Late', { due_date: '2000-01-01' })])
    expect(screen.getByText('4 open · 1 overdue')).toBeInTheDocument()
    expect(document.title).toBe('Test board · FlowBoard')
    expect(button('Download backup')).toBeInTheDocument()
  })

  it('shows card counts on dashboard tiles', async () => {
    db.seed({ boards: [BOARD], cards: [cardRow('1', 'Late', { due_date: '2000-01-01' }), cardRow('2', 'Old', { status: 'done' })] })
    render(<Dashboard />)
    expect(await screen.findByRole('link', { name: /1 open · 1 archived.*1 overdue/ })).toBeInTheDocument()
  })
})

describe('due dates, search and backups', () => {
  it.each([
    ['2026-06-09', 'overdue', 'Overdue · Jun 9, 2026'],
    ['2026-06-10', 'soon', 'Due today'],
    ['2026-06-11', 'soon', 'Due tomorrow'],
    ['2026-06-13', 'soon', 'Due Jun 13, 2026'],
    ['2026-06-14', 'later', 'Jun 14, 2026'],
  ])('describes a card due %s', (dueDate, state, label) => {
    vi.useFakeTimers({ now: new Date(2026, 5, 10, 12) })
    expect(describeDue({ status: 'todo', dueDate })).toEqual({ state, label })
  })

  it('never calls an archived card overdue', () => {
    expect(isOverdue({ status: 'done', dueDate: '2000-01-01' })).toBe(false)
  })

  it('finds cards by every word in the title or description', () => {
    expect(matchesFilter(card, { ...NO_FILTER, query: 'REPORT numbers' })).toBe(true)
    expect(matchesFilter(card, { ...NO_FILTER, query: 'report missing' })).toBe(false)
    expect(matchesFilter(card, { ...NO_FILTER, priority: 'Low' })).toBe(false)
  })

  it('restores exactly what a backup saved', () => {
    const { id: _id, boardId: _boardId, ...saved } = card
    expect(parseBoardFile(serializeBoard('Plans', [card]))).toEqual({ name: 'Plans', cards: [saved] })
  })

  it.each([
    ['text that is not JSON', 'nope'],
    ['another app’s file', '{"app":"other"}'],
    ['a blank card title', serializeBoard('Plans', [{ ...card, title: '  ' }])],
    ['an impossible date', serializeBoard('Plans', [{ ...card, dueDate: '2026-02-30' }])],
  ])('rejects %s', (_name, text) => {
    expect(() => parseBoardFile(text)).toThrow()
  })

  it('removes the new board if restoring its cards fails', async () => {
    db.failNext('cards', 'insert')
    await expect(importBoard(parseBoardFile(serializeBoard('Plans', [card])))).rejects.toThrow()
    expect(db.rows('boards')).toEqual([])
  })
})
