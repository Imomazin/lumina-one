import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth, cloudConfigured } from './AuthContext'
import { AuthFrame } from './AuthFrame'
import { SignInForm } from './SignInForm'
import { safeNext } from './authReturn'
import { signInRequired } from './signInPolicy'

export function LoginPage() {
  const { user, loading } = useAuth()
  const [params] = useSearchParams()
  const { state } = useLocation() as { state: { linkError?: string } | null }
  const next = safeNext(params.get('next'))

  if (!loading && user) return <Navigate to={next} replace />

  return <AuthFrame>
    <section className="auth-card" aria-labelledby="signin-title">
      <p className="auth-eyebrow">Account</p>
      <h1 id="signin-title">Sign in to Lumina ONE</h1>
      {state?.linkError && <p className="auth-error" role="alert">{state.linkError}</p>}
      {loading ? <p role="status">Checking your session</p> : <SignInForm intro="Enter your work email and we will send a link that signs you in. A new address gets an account when the link is opened." />}
      <div className="grid gap-2 pt-2 border-t border-[#2c2440]">
        <Link to="/demo" className="auth-secondary">Explore the synthetic demonstration</Link>
        {!signInRequired && <p className="auth-muted">You can also <Link to="/app/overview" className="underline text-[#d8cdff]">continue as a guest</Link>. Guest work stays in this browser and is not shared or backed up.{!cloudConfigured && ' Accounts are not available on this deployment.'}</p>}
      </div>
    </section>
  </AuthFrame>
}
