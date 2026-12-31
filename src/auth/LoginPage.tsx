import { useState } from 'react'
import { Mail, ArrowLeft, ArrowUpRight, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { ROUTES } from '../routes'
import { Brand } from '../components/Brand'
import { ThemeToggle } from '../components/ThemeToggle'

export function LoginPage() {
  const { signInWithEmail } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const demo = !import.meta.env.VITE_SUPABASE_URL
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('')
    try { await signInWithEmail(email); setSent(true) }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to send magic link') }
    finally { setLoading(false) }
  }
  return <div className="login-layout">
    <header className="login-header"><Brand/><ThemeToggle/></header>
    <main className="login-content">
      <div className="login-visual"><img src="/images/lumina-optic.webp" alt=""/><div><span className="overline">Lumina One</span><h2>Clarity in every<br/><em>decision.</em></h2></div></div>
      <div className="login-side"><Link className="text-link login-back" to={ROUTES.landing}><ArrowLeft size={17}/> Back to Lumina</Link>
        {!sent ? <><h1>Welcome back.</h1><p>Sign in to your Lumina One workspace.</p>
        <form className="login-form" onSubmit={handleSubmit}><label htmlFor="email">Email address</label><div className="login-field"><Mail size={19}/><input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@company.com" autoComplete="email"/></div>{error && <p className="form-errors" role="alert">{error}</p>}<button className="gold-button" type="submit" disabled={loading}>{loading ? <><Loader2 size={19} className="animate-spin"/> Continuing…</> : <>Continue with email <ArrowUpRight size={19}/></>}</button></form><p className="login-note">{demo ? 'Demo mode: enter an email to explore the platform.' : 'We’ll email you a secure passwordless sign-in link.'}</p><Link to={ROUTES.app.overview} className="outline-button">Explore as a guest <ArrowUpRight size={17}/></Link></> : <><Mail size={32}/><h1>{demo ? 'Opening your workspace.' : 'Check your email.'}</h1><p>{demo ? 'Your demo session is ready.' : <>We sent a sign-in link to <strong>{email}</strong>.</>}</p><button className="outline-button" onClick={() => { setSent(false); setEmail('') }}>Use a different email</button></>}
      </div>
    </main>
  </div>
}
