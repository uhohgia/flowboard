// Regression tests for the high-impact accessibility fixes (WCAG 2.2).
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { BoardView } from '../components/BoardView'
import { Alert } from '../components/ui'
import { announced, button, cardRow, column, renderBoard } from './board'
import { db } from './fakeSupabase'

describe('undo has no time limit (2.2.1)', () => {
  it('stays until used or dismissed', async () => {
    await renderBoard()
    vi.useFakeTimers()
    fireEvent.click(button('Mark Alpha as done'))
    await act(() => vi.advanceTimersByTimeAsync(10 * 60_000))
    expect(button(/^Undo: Archived/)).toBeInTheDocument()
    fireEvent.click(button(/^Dismiss: Archived/))
    expect(screen.queryByRole('button', { name: /^Undo:/ })).not.toBeInTheDocument()
  })

  it('shows at most three at once', async () => {
    const { user } = await renderBoard([1, 2, 3, 4].map((n) => cardRow(String(n), `Card ${n}`)))
    for (const n of [1, 2, 3, 4]) await user.click(button(`Mark Card ${n} as done`))
    expect(screen.getAllByRole('button', { name: /^Undo:/ })).toHaveLength(3)
  })
})

describe('reordering without dragging (2.1.1, 2.5.7)', () => {
  it('reports the position and disables moves past either end', async () => {
    const { user } = await renderBoard()
    await user.click(button('Edit Alpha'))
    expect(screen.getByText('Position 1 of 3')).toBeInTheDocument()
    expect(button('Move up')).toHaveAttribute('aria-disabled', 'true')
    await user.click(button('Move up'))
    expect(db.writes).toEqual([])
    await user.click(button('Move down'))
    expect(screen.getByText('Position 2 of 3')).toBeInTheDocument()
    expect(button('Move down')).toHaveFocus()
  })

  it('explains why moving is unavailable in a sorted view', async () => {
    const { user } = await renderBoard()
    await user.selectOptions(screen.getByLabelText('Sort cards'), 'due')
    await user.click(button('Edit Alpha'))
    expect(screen.queryByRole('button', { name: 'Move up' })).not.toBeInTheDocument()
    expect(screen.getByText(/set Sort to/)).toBeInTheDocument()
  })
})

describe('popups (2.4.3, 4.1.2)', () => {
  it('opens as a named modal dialog with focus on the first field', async () => {
    const { user } = await renderBoard()
    await user.click(button('Edit Alpha'))
    expect(screen.getByRole('dialog', { name: 'Edit card' })).toBeInTheDocument()
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()
    expect(screen.getByLabelText('Name')).toHaveFocus()
  })

  it('returns focus to what opened it', async () => {
    const { user } = await renderBoard()
    await user.click(button('Edit Bravo'))
    await user.keyboard('{Escape}')
    expect(button('Edit Bravo')).toHaveFocus()
  })
})

describe('cards are operable (4.1.2, 1.3.1)', () => {
  it('uses real buttons instead of a focusable card', async () => {
    const { user } = await renderBoard()
    const alpha = screen.getByRole('article', { name: 'Alpha' })
    expect(alpha).not.toHaveAttribute('tabindex')
    within(alpha).getByRole('button', { name: 'Edit Alpha' }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})

describe('focus is not lost (2.4.3)', () => {
  it('follows a card that is marked done, and again on Undo', async () => {
    const { user } = await renderBoard()
    await user.click(button('Mark Alpha as done'))
    expect(button('Edit Alpha')).toHaveFocus()
    expect(column('done')).toContainElement(button('Edit Alpha'))
    await user.click(button(/^Undo:/))
    expect(column('todo')).toContainElement(document.activeElement as HTMLElement)
    expect(button('Edit Alpha')).toHaveFocus()
  })

  it('moves to the neighboring card after deleting, then to Add card', async () => {
    const { user } = await renderBoard([cardRow('1', 'Alpha'), cardRow('2', 'Bravo')])
    await user.click(button('Edit Alpha'))
    await user.click(button('Delete card'))
    expect(button('Edit Bravo')).toHaveFocus()
    await user.click(button('Edit Bravo'))
    await user.click(button('Delete card'))
    expect(within(column('todo')).getByRole('button', { name: 'Add card' })).toHaveFocus()
  })

  it('returns to the title after renaming', async () => {
    const { user } = await renderBoard()
    await user.click(button('Alpha'))
    await user.keyboard('Omega{Enter}')
    expect(button('Omega')).toHaveFocus()
  })

  it('returns to the search box after clearing filters', async () => {
    const { user } = await renderBoard()
    await user.type(screen.getByLabelText('Search cards'), 'zzz')
    await user.click(button('Clear filters'))
    expect(screen.getByLabelText('Search cards')).toHaveFocus()
  })
})

describe('updates are announced (4.1.3)', () => {
  it('uses one live region for card changes', async () => {
    const { user } = await renderBoard()
    expect(document.querySelectorAll('[data-announcer]')).toHaveLength(1)
    await user.click(button('Mark Alpha as done'))
    await announced('Alpha moved to Archive. Undo is available at the end of the page.')
    await user.click(button(/^Undo:/))
    await announced('Undone. Alpha is back in To Do')
  })

  it('reads out filter results', async () => {
    const { user } = await renderBoard()
    await user.type(screen.getByLabelText('Search cards'), 'alp')
    await announced('Showing 1 of 3 cards')
  })

  it('announces that a board has loaded', async () => {
    await renderBoard()
    await announced('Board loaded')
  })

  it('does not claim a board loaded when it failed', async () => {
    db.failNext('boards', 'select')
    render(<BoardView boardId="b1" />)
    await screen.findByRole('alert')
    await act(() => new Promise((resolve) => setTimeout(resolve, 250)))
    expect(document.querySelector('[data-announcer]')).not.toHaveTextContent('Board loaded')
  })

  it('only interrupts for errors', () => {
    render(
      <>
        <Alert tone="error">Broken</Alert>
        <Alert tone="info">Fine</Alert>
      </>,
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByText('Fine')).not.toHaveAttribute('role')
  })
})
