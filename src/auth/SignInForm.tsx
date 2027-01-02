import { useEffect, useState } from 'react'
import { useAuth, cloudConfigured } from './AuthContext'
import { readableError } from './teams'

const COOLDOWN = 60

/** Email link sign-in. The same link creates the account for a new address. */
export function SignInForm({ intro }: { intro?: string }) {
  const { signInWithEmail } = useAuth()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [until, setUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const wait = Math.max(0, Math.ceil((until - now) / 1000))

  useEffect(() => {
    if (!until) return
    const t = setInterval(() => { const n = Date.now(); setNow(n); if (n >= until) { setUntil(0); clearInterval(t) } }, 1000)
    return () => clearInterval(t)
  }, [until])

  async function send(address: string) {
    setBusy(true); setError('')
    try { await signInWithEmail(address); setSentTo(address.trim()); const n = Date.now(); setNow(n); setUntil(n + COOLDOWN * 1000) }
    catch (e) { setError(readableError(e, 'The sign-in link could not be sent. Try again.')) }
    finally { setBusy(false) }
  }

  if (!cloudConfigured) return <p className="auth-note" role="note">Sign-in is not set up on this deployment, so no account can be used here.</p>

  if (sentTo) return <div className="grid gap-4" aria-live="polite">
    <h2>Check your inbox</h2>
    <p>We sent a sign-in link to <strong className="text-white">{sentTo}</strong>. Open it on this device to continue. It works once and expires after a short time.</p>
    <p className="auth-muted">Nothing there after a few minutes? Check your spam folder, then send another.</p>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <div className="auth-row">
      <button type="button" className="auth-link" disabled={busy || wait > 0} onClick={() => void send(sentTo)}>{wait > 0 ? `Send again in ${wait}s` : 'Send another link'}</button>
      <button type="button" className="auth-link" onClick={() => { setSentTo(''); setError('') }}>Use a different email</button>
    </div>
  </div>

  return <form className="grid gap-4" onSubmit={e => { e.preventDefault(); void send(email) }} noValidate={false}>
    {intro && <p>{intro}</p>}
    <label className="auth-field">Work email
      <input type="email" autoComplete="email" inputMode="email" required value={email} onChange={e => setEmail(e.target.value)} aria-describedby={error ? 'signin-error' : undefined} aria-invalid={error ? true : undefined} />
    </label>
    {error && <p id="signin-error" className="auth-error" role="alert">{error}</p>}
    <button type="submit" className="auth-primary" disabled={busy || !email.trim()}>{busy ? 'Sending link' : 'Email me a sign-in link'}</button>
  </form>
}
