import { useState, type CSSProperties } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { useOrganisation } from './OrganisationContext'
import { AuthFrame } from './AuthFrame'
import { acceptInvitation, createOrganisation, isInviteCode, markOnboarded, readableError } from './teams'

type Choice = 'private' | 'create' | 'join'

const starts = [
  { to: '/app/overview', name: 'Command centre', text: 'All three engines and open decisions in one place', tone: '#d8cdff' },
  { to: '/app/strategic-studio', name: 'Lumina S · Strategy', text: 'Compare opportunities and build a portfolio', tone: '#a78bfa' },
  { to: '/app/risk-studio', name: 'Lumina R · Risk', text: 'Record risks, controls and appetite', tone: '#f17183' },
  { to: '/app/financial-studio', name: 'Lumina F · Finance', text: 'Model cash flows and appraise investments', tone: '#f4c15d' },
  { to: '/demo', name: 'Worked example', text: 'Follow a synthetic organisation end to end', tone: '#7fd6bd' },
]

/** First-run setup for a signed-in account: where work is kept, then where to begin. */
export default function Welcome() {
  const { user, signOut } = useAuth()
  const { accountId, organisation, refresh, selectOrganisation, ready } = useOrganisation()
  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2>(1)
  const [choice, setChoice] = useState<Choice>('private')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  async function setUp() {
    if (!accountId) return
    setBusy(true); setError('')
    try {
      if (choice === 'create') {
        const id = await createOrganisation(name, accountId)
        await refresh(); selectOrganisation(id); setDone(`${name.trim()} is ready. You are its owner and can invite people from Collaboration.`)
      } else if (choice === 'join') {
        const id = await acceptInvitation(code)
        await refresh(); selectOrganisation(id); setDone('You have joined the organisation.')
      } else {
        selectOrganisation(null); setDone('Your private workspace is ready. Only you can see what you save in it.')
      }
      setStep(2)
    } catch (e) { setError(readableError(e)) } finally { setBusy(false) }
  }

  async function begin(to: string) {
    setBusy(true); setError('')
    try { if (user) await markOnboarded(user.id); void navigate(to) }
    catch (e) { setError(readableError(e, 'Your choice could not be saved. Try again.')) }
    finally { setBusy(false) }
  }

  if (!user) return <Navigate to="/login?next=%2Fapp%2Fwelcome" replace />

  const valid = choice === 'private' || (choice === 'create' ? name.trim().length > 0 && name.trim().length <= 160 : isInviteCode(code))

  return <AuthFrame aside={<span className="flex items-center gap-3 text-sm text-[#c4bdd6]"><span className="hidden sm:inline">{user?.email}</span><button type="button" className="auth-link" onClick={() => void signOut()}>Sign out</button></span>}>
    <section className="auth-card wide" aria-labelledby="welcome-title">
      <ol className="auth-steps" aria-label="Setup steps"><li aria-current={step === 1 ? 'step' : undefined}>1. Workspace</li><li aria-hidden="true">·</li><li aria-current={step === 2 ? 'step' : undefined}>2. Starting point</li></ol>
      {step === 1 ? <>
        <h1 id="welcome-title">Welcome to Lumina ONE</h1>
        <p>Choose where your work is kept. You can create or join organisations later from Collaboration.</p>
        <form className="grid gap-4" onSubmit={e => { e.preventDefault(); void setUp() }}>
          <fieldset className="auth-choices">
            <legend>Workspace</legend>
            <div className="auth-choice"><input id="ws-private" type="radio" name="workspace" checked={choice === 'private'} onChange={() => setChoice('private')} aria-describedby="ws-private-d" /><label htmlFor="ws-private"><strong>Work on my own</strong></label><small id="ws-private-d">A private workspace that only you can see.</small></div>
            <div className="auth-choice"><input id="ws-create" type="radio" name="workspace" checked={choice === 'create'} onChange={() => setChoice('create')} aria-describedby="ws-create-d" /><label htmlFor="ws-create"><strong>Create an organisation</strong></label><small id="ws-create-d">Share models, actions and evidence with people you invite. You become its owner.</small>
              {choice === 'create' && <label className="auth-field">Organisation name<input value={name} onChange={e => setName(e.target.value)} maxLength={160} required autoFocus /></label>}
            </div>
            <div className="auth-choice"><input id="ws-join" type="radio" name="workspace" checked={choice === 'join'} onChange={() => setChoice('join')} aria-describedby="ws-join-d" /><label htmlFor="ws-join"><strong>Join an organisation</strong></label><small id="ws-join-d">Use the invitation code you were sent. It must have been issued to {user?.email || 'your email address'}.</small>
              {choice === 'join' && <label className="auth-field">Invitation code<input value={code} onChange={e => setCode(e.target.value)} maxLength={64} autoComplete="off" spellCheck={false} required autoFocus /></label>}
            </div>
          </fieldset>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <div className="auth-row">
            <button type="button" className="auth-link" disabled={busy} onClick={() => void begin('/app/overview')}>Skip setup</button>
            <button type="submit" className="auth-primary" disabled={busy || !ready || !valid}>{busy ? 'Setting up' : 'Continue'}</button>
          </div>
        </form>
      </> : <>
        <h1 id="welcome-title" tabIndex={-1}>Where would you like to start?</h1>
        {done && <p className="auth-note" role="status">{done}</p>}
        {organisation && <p className="auth-muted">Working in {organisation.name} as {organisation.role}.</p>}
        <div className="auth-starts">
          {starts.map(s => <button key={s.to} type="button" className="auth-start" style={{ '--tone': s.tone } as CSSProperties} disabled={busy} onClick={() => void begin(s.to)}><strong>{s.name}</strong><span>{s.text}</span></button>)}
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
      </>}
    </section>
  </AuthFrame>
}
