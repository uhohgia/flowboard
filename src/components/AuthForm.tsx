import { useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { Alert, Button, Field, Input, Logo, Tabs } from './ui'
import styles from './AuthForm.module.css'

type Mode = 'password' | 'magic' | 'signup'

const TABS = [
  { id: 'password', label: 'Password' },
  { id: 'magic', label: 'Magic link' },
  { id: 'signup', label: 'Sign up' },
] as const satisfies ReadonlyArray<{ id: Mode; label: string }>

const SUBMIT_LABEL: Record<Mode, string> = {
  password: 'Sign in',
  magic: 'Send magic link',
  signup: 'Sign up',
}

export function AuthForm() {
  const [mode, setMode] = useState<Mode>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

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
    } else if (mode === 'magic') {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) setError(error.message)
      else setInfo('Check your email for a sign-in link.')
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else if (!data.session) setInfo('Check your email to confirm your account, then sign in.')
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
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
    if (error) setError(error.message)
    else setInfo('Password reset email sent. Check your inbox.')
  }

  return (
    <div className={styles.page}>
      <div className={styles.brand}>
        <Logo size="lg" />
        <h1 className={styles.title}>FlowBoard</h1>
        <p className={styles.subtitle}>
          {mode === 'signup' ? 'Create an account to get started' : 'Sign in to manage your boards'}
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
                minLength={6}
                autoComplete={mode === 'password' ? 'current-password' : 'new-password'}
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
