import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { useOrganisation } from './OrganisationContext'
import { AuthFrame } from './AuthFrame'
import { SignInForm } from './SignInForm'
import { acceptInvitation, isInviteCode, markOnboarded, onboarded, readableError } from './teams'

const readCode = () => { const raw = window.location.hash.replace(/^#/, ''); return isInviteCode(raw) ? raw.toLowerCase() : '' }

/** Opened from an invitation link: sign in if needed, then confirm joining. Nothing is joined without the click. */
export default function JoinPage() {
  const { user, loading } = useAuth()
  const { refresh, selectOrganisation } = useOrganisation()
  const navigate = useNavigate()
  const [code] = useState(readCode)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Remove the code from the address bar so it is not left in history or shared by copying the URL.
  useEffect(() => { if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search) }, [])
  useEffect(() => { if (user) setError('') }, [user])

  async function join() {
    setBusy(true); setError('')
    try {
      const id = await acceptInvitation(code)
      await refresh(); selectOrganisation(id)
      if (user && !onboarded(user)) await markOnboarded(user.id).catch(() => undefined)
      void navigate('/app/overview', { replace: true })
    } catch (e) { setError(readableError(e)) } finally { setBusy(false) }
  }

  return <AuthFrame>
    <section className="auth-card" aria-labelledby="join-title">
      <p className="auth-eyebrow">Invitation</p>
      <h1 id="join-title">Join an organisation</h1>
      {!code ? <>
        <p className="auth-error" role="alert">This invitation link is incomplete. Ask the person who invited you for a new link, or paste the code during setup.</p>
        <Link to={user ? '/app/welcome' : '/login'} className="auth-secondary">{user ? 'Enter a code' : 'Sign in'}</Link>
      </> : loading ? <p role="status">Checking your session</p> : !user ? <>
        <p>Sign in with the email address the invitation was sent to. Keep this tab open: once you follow the link in your email, come back here to finish joining.</p>
        <SignInForm />
      </> : <>
        <p>You are signed in as <strong className="text-white">{user.email}</strong>. Joining gives you the access level chosen by the person who invited you.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="button" className="auth-primary" disabled={busy} onClick={() => void join()}>{busy ? 'Joining' : 'Join organisation'}</button>
      </>}
    </section>
  </AuthFrame>
}
