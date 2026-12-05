import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { db, fakeSupabase } from './fakeSupabase'

vi.mock('../supabase', async () => ({ supabase: (await import('./fakeSupabase')).fakeSupabase }))

const ok = () => Promise.resolve({ data: { session: null }, error: null })

beforeEach(() => {
  // A second line of defence: any real network request fails the test.
  const blocked = () => {
    throw new Error('Tests must not use the network')
  }
  vi.stubGlobal('fetch', vi.fn(blocked))
  vi.stubGlobal('WebSocket', vi.fn(blocked))
  vi.spyOn(console, 'error').mockImplementation(() => {}) // the app logs the errors tests provoke

  Object.assign(fakeSupabase.auth, {
    getSession: vi.fn(ok),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signOut: vi.fn(ok),
    signInWithPassword: vi.fn(ok),
    signInWithOtp: vi.fn(ok),
    resetPasswordForEmail: vi.fn(ok),
  })

  // jsdom has no modal dialogs. This covers opening and closing; real browsers do the focus trapping.
  if (typeof HTMLDialogElement !== 'undefined') {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      if (!this.open) return
      this.removeAttribute('open')
      queueMicrotask(() => this.dispatchEvent(new Event('close')))
    }
  }
})

afterEach(() => {
  cleanup()
  db.reset()
  vi.useRealTimers()
  if (typeof window !== 'undefined') {
    localStorage.clear()
    window.location.hash = ''
  }
})
