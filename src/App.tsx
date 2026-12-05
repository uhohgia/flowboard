import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { useRoute } from './lib/route'
import { clearBoardCache } from './lib/cache'
import { AuthForm } from './components/AuthForm'
import { BoardView } from './components/BoardView'
import { Dashboard } from './components/Dashboard'
import { Navbar } from './components/ui'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const route = useRoute()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') clearBoardCache()
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) return null
  if (!session) return <AuthForm />

  return (
    <>
      <Navbar userEmail={session.user.email ?? ''} onSignOut={() => void supabase.auth.signOut()} />
      {route.name === 'board' ? <BoardView key={route.id} boardId={route.id} /> : <Dashboard />}
    </>
  )
}
