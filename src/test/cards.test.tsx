// Core behavior: creating, editing, moving and deleting cards.
import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { announced, button, cardRow, column, drag, renderBoard, titles } from './board'
import { db } from './fakeSupabase'

describe('creating cards', () => {
  it('saves a new card at the end of the chosen column', async () => {
    const { user } = await renderBoard()
    await user.click(within(column('todo')).getByRole('button', { name: 'Add card' }))
    await user.type(screen.getByLabelText('Name'), '  Delta  ')
    await user.type(screen.getByLabelText('Description'), '  Ship it  ')
    await user.selectOptions(screen.getByLabelText('Priority'), 'High')
    await user.type(screen.getByLabelText('Due Date'), '2099-02-03')
    await user.click(button('Save'))

    expect(titles('todo')).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta'])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(db.rows('cards')).toHaveLength(4))
    expect(db.writes).toHaveLength(1)
    expect(db.writes[0]).toMatchObject({
      table: 'cards',
      op: 'insert',
      payload: {
        board_id: 'b1',
        title: 'Delta',
        description: 'Ship it',
        priority: 'High',
        due_date: '2099-02-03',
        status: 'todo',
        position: 4000,
      },
    })
  })

  it('requires a name and a due date', async () => {
    const { user } = await renderBoard()
    await user.click(within(column('in-progress')).getByRole('button', { name: 'Add card' }))
    await user.type(screen.getByLabelText('Name'), 'No date')
    await user.click(button('Save'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(db.writes).toEqual([])
  })

  it.each(['new', 'existing'])('rejects a name made only of spaces on the form for the %s card', async (kind) => {
    const { user } = await renderBoard()
    await user.click(kind === 'new' ? within(column('todo')).getByRole('button', { name: 'Add card' }) : button('Edit Alpha'))
    const name = screen.getByLabelText<HTMLInputElement>('Name')
    await user.clear(name)
    await user.type(name, '   ')
    if (kind === 'new') await user.type(screen.getByLabelText('Due Date'), '2099-02-03')
    await user.click(button('Save'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(name.validationMessage).toBe('Enter a name, not just spaces.')
    expect(db.writes).toEqual([])

    await user.type(name, 'Real name')
    expect(name.validationMessage).toBe('')
    await user.click(button('Save'))
    await waitFor(() => expect(db.writes).toHaveLength(1))
  })

  it('creates nothing when cancelled', async () => {
    const { user } = await renderBoard()
    await user.click(within(column('todo')).getByRole('button', { name: 'Add card' }))
    await user.type(screen.getByLabelText('Name'), 'Never mind')
    await user.click(button('Cancel'))
    expect(titles('todo')).toHaveLength(3)
    expect(db.writes).toEqual([])
  })

  it('clears a filter that would hide the new card', async () => {
    const { user } = await renderBoard()
    await user.type(screen.getByLabelText('Search cards'), 'Alpha')
    await user.click(within(column('todo')).getByRole('button', { name: 'Add card' }))
    await user.type(screen.getByLabelText('Name'), 'Zulu')
    await user.type(screen.getByLabelText('Due Date'), '2099-02-03')
    await user.click(button('Save'))
    expect(screen.getByLabelText('Search cards')).toHaveValue('')
    expect(titles('todo')).toContain('Zulu')
  })
})

describe('editing cards', () => {
  it('saves changes from the card form without moving the card', async () => {
    const { user } = await renderBoard()
    await user.click(button('Edit Bravo'))
    expect(screen.getByLabelText('Name')).toHaveValue('Bravo')
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Bravo two')
    await user.selectOptions(screen.getByLabelText('Priority'), 'Low')
    await user.click(button('Save'))

    expect(titles('todo')).toEqual(['Alpha', 'Bravo two', 'Charlie'])
    await waitFor(() => expect(db.card('2')).toMatchObject({ title: 'Bravo two', priority: 'Low', position: 2000 }))
    expect(db.writes[0].payload).not.toHaveProperty('status')
    expect(db.writes[0].payload).not.toHaveProperty('position')
  })

  it('moves the card to the end of a column picked in the form', async () => {
    const { user } = await renderBoard([...[cardRow('1', 'Alpha')], cardRow('2', 'Busy', { status: 'in-progress' })])
    await user.click(button('Edit Alpha'))
    await user.selectOptions(screen.getByLabelText('Column'), 'in-progress')
    await user.click(button('Save'))
    expect(titles('in-progress')).toEqual(['Busy', 'Alpha'])
    await waitFor(() => expect(db.card('1')).toMatchObject({ status: 'in-progress', position: 3000 }))
  })

  it('renames inline with Enter', async () => {
    const { user } = await renderBoard()
    await user.click(button('Alpha'))
    await user.clear(screen.getByLabelText('Card title'))
    await user.type(screen.getByLabelText('Card title'), 'Renamed{Enter}')
    expect(titles('todo')[0]).toBe('Renamed')
    await waitFor(() => expect(db.card('1')?.title).toBe('Renamed'))
    expect(db.writes).toEqual([{ table: 'cards', op: 'update', payload: { title: 'Renamed' }, filters: { id: '1' } }])
  })

  it.each([
    ['Escape', 'Changed{Escape}'],
    ['a blank title', '   {Enter}'],
  ])('keeps the old title after %s', async (_name, typed) => {
    const { user } = await renderBoard()
    await user.click(button('Alpha'))
    await user.clear(screen.getByLabelText('Card title'))
    await user.type(screen.getByLabelText('Card title'), typed)
    expect(titles('todo')[0]).toBe('Alpha')
    expect(db.writes).toEqual([])
  })

  it('shows changes made elsewhere', async () => {
    await renderBoard()
    db.card('1')!.title = 'Changed on another device'
    db.emitChange()
    expect(await screen.findByRole('article', { name: 'Changed on another device' })).toBeInTheDocument()
  })
})

describe('moving cards', () => {
  it('marks a card done and restores it to To Do', async () => {
    const { user } = await renderBoard()
    await user.click(button('Mark Bravo as done'))
    expect(titles('done')).toEqual(['Bravo'])
    await waitFor(() => expect(db.card('2')?.status).toBe('done'))
    await user.click(button('Restore Bravo to To Do'))
    expect(titles('todo')).toEqual(['Alpha', 'Charlie', 'Bravo'])
    await waitFor(() => expect(db.card('2')?.status).toBe('todo'))
  })

  it('drags a card above another card', async () => {
    await renderBoard()
    drag('Charlie', 'todo', 'Alpha').drop()
    expect(titles('todo')).toEqual(['Charlie', 'Alpha', 'Bravo'])
    await waitFor(() => expect(db.card('3')?.position).toBe(0))
  })

  it('drags a card between two cards', async () => {
    await renderBoard()
    drag('Charlie', 'todo', 'Bravo').drop()
    expect(titles('todo')).toEqual(['Alpha', 'Charlie', 'Bravo'])
    await waitFor(() => expect(db.card('3')?.position).toBe(1500))
  })

  it('drags a card to another column', async () => {
    await renderBoard()
    drag('Alpha', 'in-progress').drop()
    expect(titles('in-progress')).toEqual(['Alpha'])
    await waitFor(() => expect(db.card('1')?.status).toBe('in-progress'))
    await announced('Alpha moved to In Progress')
  })

  it('moves a card up and down from the card form', async () => {
    const { user } = await renderBoard()
    await user.click(button('Edit Bravo'))
    await user.click(button('Move up'))
    expect(titles('todo')).toEqual(['Bravo', 'Alpha', 'Charlie'])
    await user.click(button('Move down'))
    await user.click(button('Move down'))
    expect(titles('todo')).toEqual(['Alpha', 'Charlie', 'Bravo'])
    await waitFor(() => expect(db.card('2')?.position).toBeGreaterThan(3000))
  })
})

describe('deleting cards', () => {
  it('removes the card from the board and the database', async () => {
    const { user } = await renderBoard()
    await user.click(button('Edit Bravo'))
    await user.click(button('Delete card'))
    expect(titles('todo')).toEqual(['Alpha', 'Charlie'])
    await waitFor(() => expect(db.card('2')).toBeUndefined())
    expect(db.writes).toEqual([{ table: 'cards', op: 'delete', payload: undefined, filters: { id: '2' } }])
  })

  it('brings it back with the same id and place on Undo', async () => {
    const { user } = await renderBoard()
    await user.click(button('Edit Bravo'))
    await user.click(button('Delete card'))
    await user.click(button(/^Undo: Deleted/))
    expect(titles('todo')).toEqual(['Alpha', 'Bravo', 'Charlie'])
    await waitFor(() => expect(db.card('2')).toMatchObject({ title: 'Bravo', position: 2000 }))
  })
})
