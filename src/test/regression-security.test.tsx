// Regression tests for the client side of the security audit. Database rules are checked in tests/.
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthForm } from '../components/AuthForm'
import { createBoard, insertCard, moveCard, updateCardFields } from '../db'
import { claimBoardCache } from '../lib/cache'
import { button } from './board'
import { db, fakeSupabase } from './fakeSupabase'

const createClient = vi.hoisted(() => vi.fn(() => ({})))
vi.mock('@supabase/supabase-js', () => ({ createClient }))

const save = () => {
  localStorage.setItem('flowboard:board:b1', 'private')
  localStorage.setItem('flowboard:view:b1', 'private')
}

describe('saved data in the browser', () => {
  it('is kept for the same account', () => {
    claimBoardCache('me')
    save()
    claimBoardCache('me')
    expect(localStorage.getItem('flowboard:board:b1')).toBe('private')
  })

  it.each([
    ['signing out', null],
    ['another account signing in', 'someone-else'],
  ])('is erased on %s', (_name, next) => {
    claimBoardCache('me')
    save()
    claimBoardCache(next)
    expect(localStorage.getItem('flowboard:board:b1')).toBeNull()
    expect(localStorage.getItem('flowboard:view:b1')).toBeNull()
  })

  it('is erased when the app starts with no session', async () => {
    save()
    render(<App />)
    await screen.findByRole('button', { name: 'Sign in' })
    expect(localStorage.getItem('flowboard:board:b1')).toBeNull()
  })

  it('still ends the session on this device if the server cannot be reached', async () => {
    const session = { user: { id: 'me', email: 'someone@example.com' } }
    vi.mocked(fakeSupabase.auth.getSession).mockResolvedValue({ data: { session }, error: null })
    vi.mocked(fakeSupabase.auth.signOut).mockResolvedValueOnce({ data: null, error: { message: 'offline' } })
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(fakeSupabase.auth.signOut).toHaveBeenLastCalledWith({ scope: 'local' }))
  })
})

describe('sign-in', () => {
  it('offers no way to create an account', () => {
    render(<AuthForm />)
    expect(screen.queryByText(/sign up|create account|register/i)).not.toBeInTheDocument()
  })

  it('never creates a user from a magic link, and returns to the app', async () => {
    const user = userEvent.setup()
    render(<AuthForm />)
    await user.click(screen.getByRole('tab', { name: 'Magic link' }))
    await user.type(screen.getByLabelText('Email Address'), 'someone@example.com')
    await user.click(button('Send magic link'))
    expect(fakeSupabase.auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'someone@example.com',
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/app/` },
    })
  })

  it('sends password reset links back to the app', async () => {
    const user = userEvent.setup()
    render(<AuthForm />)
    await user.type(screen.getByLabelText('Email Address'), 'someone@example.com')
    await user.click(button('Forgot password?'))
    expect(fakeSupabase.auth.resetPasswordForEmail).toHaveBeenCalledWith('someone@example.com', {
      redirectTo: `${window.location.origin}/app/`,
    })
  })

  it('uses the PKCE flow', async () => {
    await vi.importActual('../supabase')
    expect(createClient).toHaveBeenCalledWith('http://supabase.invalid', 'test-key', { auth: { flowType: 'pkce' } })
  })
})

describe('database writes', () => {
  it('only send columns the database lets signed-in users write', async () => {
    const card = {
      id: 'c1', boardId: 'b1', title: 'T', description: '', priority: 'Low' as const,
      dueDate: '2099-01-01', status: 'todo' as const, position: 1,
    }
    await createBoard('Plans')
    await insertCard(card)
    await updateCardFields('c1', card, { status: 'done', position: 2 })
    await moveCard('c1', 'todo', 3)
    const columns = db.writes.map((w) => Object.keys(w.payload as object).sort())
    expect(columns).toEqual([
      ['name'],
      ['board_id', 'description', 'due_date', 'id', 'position', 'priority', 'status', 'title'],
      ['description', 'due_date', 'position', 'priority', 'status', 'title'],
      ['position', 'status'],
    ])
  })
})
