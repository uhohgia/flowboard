import { useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { announce } from '../lib/announce'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { Alert, Button, Field, Input, Logo, Tabs } from './ui'
import styles from './AuthForm.module.css'

// No sign-up: accounts are managed by the project owner in Supabase.
type Mode = 'password' | 'magic'

const TABS = [
  { id: 'password', label: 'Password' },
  { id: 'magic', label: 'Magic link' },
] as const satisfies ReadonlyArray<{ id: Mode; label: string }>

const SUBMIT_LABEL: Record<Mode, string> = {
  password: 'Sign in',
  magic: 'Send magic link',
}

/** Where email links should bring people back to. */
const appUrl = () => `${window.location.origin}/app/`

export function AuthForm() {
  useDocumentTitle('Sign in')
  const [mode, setMode] = useState<Mode>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  /** Show a confirmation and read it out. */
  const showInfo = (message: string) => {
    setInfo(message)
    announce(message)
  }

  const changeMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setInfo(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInfo(null)

    if (mode === 'password') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: appUrl(), shouldCreateUser: false },
      })
      if (error) setError(error.message)
      else showInfo('Check your email for a sign-in link.')
    }
    setBusy(false)
  }

  const forgotPassword = async () => {
    setError(null)
    setInfo(null)
    if (!email) {
      setError('Enter your email address first.')
      return
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl() })
    if (error) setError(error.message)
    else showInfo('Password reset email sent. Check your inbox.')
  }

  return (
    <div className={styles.page}>
      <div className={styles.brand}>
        <Logo size="lg" />
        <h1 className={styles.title}>FlowBoard</h1>
        <p className={styles.subtitle}>
          Sign in to manage your boards
        </p>
      </div>

      <div className={styles.card}>
        <Tabs label="Sign-in method" tabs={TABS} value={mode} onChange={changeMode} />
        <form className={styles.form} onSubmit={(e) => void submit(e)}>
          <Field label="Email Address">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </Field>
          {mode !== 'magic' && (
            <Field label="Password">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </Field>
          )}
          {mode === 'password' && (
            <div className={styles.forgot}>
              <Button variant="link" onClick={() => void forgotPassword()}>
                Forgot password?
              </Button>
            </div>
          )}
          {error && <Alert tone="error">{error}</Alert>}
          {info && <Alert tone="info">{info}</Alert>}
          <Button type="submit" fullWidth disabled={busy}>
            {busy ? 'Please wait…' : SUBMIT_LABEL[mode]}
          </Button>
        </form>
      </div>
    </div>
  )
}
