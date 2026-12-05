import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { useRoute } from './lib/route'
import { claimBoardCache } from './lib/cache'
import { AuthForm } from './components/AuthForm'
import { BoardView } from './components/BoardView'
import { Dashboard } from './components/Dashboard'
import { Navbar } from './components/ui'

/** Sign out everywhere; if the server can't be reached, still end the session on this device. */
async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) await supabase.auth.signOut({ scope: 'local' })
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const route = useRoute()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      claimBoardCache(data.session?.user.id ?? null)
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      // INITIAL_SESSION is handled by getSession above.
      if (event !== 'INITIAL_SESSION') claimBoardCache(s?.user.id ?? null)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) return null
  if (!session) return <AuthForm />

  return (
    <>
      <Navbar userEmail={session.user.email ?? ''} onSignOut={() => void signOut()} />
      {route.name === 'board' ? <BoardView key={route.id} boardId={route.id} /> : <Dashboard />}
    </>
  )
}
