// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '@supabase/supabase-js'

const s = vi.hoisted(() => ({
  user: null as User | null, loading: false, configured: true, required: false,
  orgs: [] as { id: string; name: string; role: string }[], ready: true,
  signIn: vi.fn(), signOut: vi.fn(), refresh: vi.fn(), select: vi.fn(),
  create: vi.fn(), accept: vi.fn(), mark: vi.fn(),
}))
vi.mock('./AuthContext', () => ({
  useAuth: () => ({ user: s.user, loading: s.loading, session: null, signInWithEmail: s.signIn, signOut: s.signOut }),
  get cloudConfigured() { return s.configured },
  supabase: {},
}))
vi.mock('./OrganisationContext', () => ({
  useOrganisation: () => ({ accountId: s.user?.id ?? null, organisations: s.orgs, organisation: null, ready: s.ready, refresh: s.refresh, selectOrganisation: s.select }),
}))
vi.mock('./signInPolicy', () => ({ get signInRequired() { return s.required } }))
vi.mock('./teams', async (orig) => ({ ...(await orig<typeof import('./teams')>()), createOrganisation: s.create, acceptInvitation: s.accept, markOnboarded: s.mark }))
import { rememberOnboarded } from './teams'

import { ProtectedRoute } from './ProtectedRoute'
import { LoginPage } from './LoginPage'
import Welcome from './Welcome'
import JoinPage from './JoinPage'

let n = 0
const account = (meta: Record<string, unknown> = {}) => ({ id: 'u' + String(++n), email: 'ana@calder.example', user_metadata: meta }) as unknown as User
function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + l.search}</p> }
const app = (path: string, state?: unknown) => render(<MemoryRouter initialEntries={[state ? { pathname: path.split('?')[0], search: path.includes('?') ? '?' + path.split('?')[1] : '', state } : path]}>
  <Routes>
    <Route path="/app/welcome" element={<ProtectedRoute welcome><Welcome /></ProtectedRoute>} />
    <Route path="/app/*" element={<ProtectedRoute><h1>Workspace</h1></ProtectedRoute>} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/join" element={<JoinPage />} />
    <Route path="*" element={<p>elsewhere</p>} />
  </Routes><Where /></MemoryRouter>)

beforeEach(() => { Object.assign(s, { user: null, loading: false, configured: true, required: false, orgs: [], ready: true }); for (const f of [s.signIn, s.signOut, s.refresh, s.select, s.create, s.accept, s.mark]) f.mockReset(); s.refresh.mockResolvedValue(undefined); s.mark.mockImplementation((id: string) => { rememberOnboarded(id); return Promise.resolve() }) })
afterEach(() => { vi.useRealTimers(); window.history.replaceState(null, '', '/') })

describe('route guard', () => {
  it('lets guests in when sign-in is not required', () => {
    app('/app/overview')
    expect(screen.getByRole('heading', { name: 'Workspace' })).toBeTruthy()
  })
  it('sends guests to sign in, keeping where they were going, when required', () => {
    s.required = true
    app('/app/risk-studio?tab=register')
    expect(screen.getByTestId('where').textContent).toBe('/login?next=%2Fapp%2Frisk-studio%3Ftab%3Dregister')
  })
  it('refuses entry rather than falling back to guest access when required but not configured', () => {
    Object.assign(s, { required: true, configured: false })
    app('/app/overview')
    expect(screen.getByRole('alert').textContent).toContain('sign-in service is not configured')
    expect(screen.queryByRole('heading', { name: 'Workspace' })).toBeNull()
  })
  it('shows the welcome flow once to a new account', () => {
    s.user = account()
    app('/app/overview')
    expect(screen.getByTestId('where').textContent).toBe('/app/welcome')
  })
  it('does not redirect an account that finished setup or already has an organisation', () => {
    s.user = account({ lumina_onboarded_at: '2027-01-02T10:00:00Z' })
    const a = app('/app/overview')
    expect(screen.getByRole('heading', { name: 'Workspace' })).toBeTruthy()
    a.unmount()
    Object.assign(s, { user: account(), orgs: [{ id: 'o1', name: 'Calder', role: 'editor' }] })
    app('/app/overview')
    expect(screen.getByRole('heading', { name: 'Workspace' })).toBeTruthy()
  })
})

describe('sign-in page', () => {
  it('shows why a link failed', () => {
    app('/login', { linkError: 'That sign-in link has expired or was already used. Request a new one below.' })
    expect(screen.getByRole('alert').textContent).toContain('expired')
  })
  it('sends a link, then limits resending for a minute', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    s.signIn.mockResolvedValue(undefined)
    app('/login')
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'ana@calder.example' } })
    fireEvent.click(screen.getByRole('button', { name: 'Email me a sign-in link' }))
    await screen.findByRole('heading', { name: 'Check your inbox' })
    expect(s.signIn).toHaveBeenCalledWith('ana@calder.example')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /Send again in 60s/ }).disabled).toBe(true)
    await act(async () => { await vi.advanceTimersByTimeAsync(61000) })
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Send another link' }).disabled).toBe(false)
  })
  it('explains rate limiting in plain words', async () => {
    s.signIn.mockRejectedValue(new Error('For security purposes, you can only request this after 40 seconds.'))
    app('/login')
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'ana@calder.example' } })
    fireEvent.click(screen.getByRole('button', { name: 'Email me a sign-in link' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Too many requests. Wait a minute and try again.')
  })
  it('offers no form when accounts are not configured', () => {
    s.configured = false
    app('/login')
    expect(screen.queryByLabelText('Work email')).toBeNull()
    expect(screen.getByRole('note').textContent).toContain('not set up')
  })
  it('returns a signed-in visitor to a safe destination only', () => {
    s.user = account({ lumina_onboarded_at: 'x' })
    const a = app('/login?next=%2Fapp%2Ffinancial-studio')
    expect(screen.getByTestId('where').textContent).toBe('/app/financial-studio')
    a.unmount()
    app('/login?next=https%3A%2F%2Fevil.example')
    expect(screen.getByTestId('where').textContent).toBe('/app/enterprise-workspace')
  })
})

describe('welcome flow', () => {
  it('creates an organisation, then records setup only when a starting point is chosen', async () => {
    s.user = account()
    s.create.mockResolvedValue('org-9')
    app('/app/welcome')
    fireEvent.click(screen.getByLabelText('Create an organisation'))
    fireEvent.change(screen.getByLabelText('Organisation name'), { target: { value: 'Calder Group' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', { name: 'Where would you like to start?' })
    expect(s.create).toHaveBeenCalledWith('Calder Group', s.user?.id)
    expect(s.select).toHaveBeenCalledWith('org-9')
    expect(s.mark).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /Lumina R · Risk/ }))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/app/risk-studio'))
    expect(s.mark).toHaveBeenCalledTimes(1)
  })
  it('keeps Continue disabled until an invitation code is well formed', () => {
    s.user = account()
    app('/app/welcome')
    fireEvent.click(screen.getByLabelText('Join an organisation'))
    const go = screen.getByRole<HTMLButtonElement>('button', { name: 'Continue' })
    fireEvent.change(screen.getByLabelText('Invitation code'), { target: { value: 'abc' } })
    expect(go.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Invitation code'), { target: { value: 'c'.repeat(64) } })
    expect(go.disabled).toBe(false)
  })
  it('stays put and says so if setup cannot be saved', async () => {
    s.user = account()
    s.mark.mockRejectedValue(new Error('network down'))
    app('/app/welcome')
    fireEvent.click(screen.getByRole('button', { name: 'Skip setup' }))
    expect((await screen.findByRole('alert')).textContent).toContain('could not reach')
    expect(screen.getByTestId('where').textContent).toBe('/app/welcome')
  })
  it('sends guests to sign in', () => {
    app('/app/welcome')
    expect(screen.getByTestId('where').textContent).toBe('/login?next=%2Fapp%2Fwelcome')
  })
})

describe('join link', () => {
  const code = 'd'.repeat(64)
  it('removes the code from the address bar and asks a guest to sign in', () => {
    window.history.replaceState(null, '', '/join#' + code)
    app('/join')
    expect(window.location.hash).toBe('')
    expect(screen.getByLabelText('Work email')).toBeTruthy()
    expect(s.accept).not.toHaveBeenCalled()
  })
  it('joins only after the signed-in person confirms', async () => {
    s.user = account({ lumina_onboarded_at: 'x' })
    s.accept.mockResolvedValue('org-3')
    window.history.replaceState(null, '', '/join#' + code)
    app('/join')
    expect(s.accept).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Join organisation' }))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/app/overview'))
    expect(s.accept).toHaveBeenCalledWith(code)
    expect(s.select).toHaveBeenCalledWith('org-3')
  })
  it('explains a code issued to another email', async () => {
    s.user = account()
    s.accept.mockRejectedValue({ message: 'Invalid or unavailable invitation' })
    window.history.replaceState(null, '', '/join#' + code)
    app('/join')
    fireEvent.click(screen.getByRole('button', { name: 'Join organisation' }))
    expect((await screen.findByRole('alert')).textContent).toContain('different email address')
  })
  it('handles a missing code', () => {
    window.history.replaceState(null, '', '/join')
    app('/join')
    expect(screen.getByRole('alert').textContent).toContain('incomplete')
  })
})
