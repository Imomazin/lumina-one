import type { User } from '@supabase/supabase-js'
import { supabase } from './AuthContext'

/** Team operations shared by the welcome flow, join links and team administration. RLS decides what each call may do. */

const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
export const isInviteCode = (value: string) => /^[0-9a-f]{64}$/i.test(value.trim())

/** A one-use code and the SHA-256 hash that is stored. Only the hash leaves the browser. */
export async function newInviteCode() {
  const code = hex(crypto.getRandomValues(new Uint8Array(32)))
  const hash = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))))
  return { code, hash }
}

/** The code travels in the hash, which browsers do not send to the server or put in request logs. */
export const joinLink = (origin: string, code: string) => `${origin}/join#${code}`

export function readableError(e: unknown, fallback = 'The request failed. Try again.') {
  const message = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : ''
  if (/security purposes|rate limit|too many/i.test(message)) return 'Too many requests. Wait a minute and try again.'
  if (/invalid.*email|email.*invalid/i.test(message)) return 'Enter a valid email address.'
  if (/failed to fetch|network/i.test(message)) return 'Lumina could not reach the sign-in service. Check your connection and try again.'
  if (/invalid or unavailable invitation/i.test(message)) return 'This invitation cannot be used with the account you are signed in with. It may have expired or been used, or it was sent to a different email address.'
  if (/confirm your email/i.test(message)) return 'Confirm your email address before joining an organisation.'
  return message || fallback
}

export async function createOrganisation(name: string, ownerId: string) {
  const clean = name.trim()
  if (!clean) throw new Error('Enter an organisation name.')
  if (clean.length > 160) throw new Error('Use 160 characters or fewer.')
  const id = crypto.randomUUID()
  const r = await supabase.from('lumina_organisations').insert({ id, name: clean, owner_id: ownerId })
  if (r.error) throw r.error
  return id
}

/** Redeems an invitation for the signed-in account. The database checks the code, its expiry and that the email matches. */
export async function acceptInvitation(code: string) {
  if (!isInviteCode(code)) throw new Error('That invitation code is not valid. Check it was copied in full.')
  const r = await supabase.rpc('lumina_accept_invitation', { p_token: code.trim().toLowerCase() })
  if (r.error) throw r.error
  return String(r.data)
}

// Accounts that finished setup in this tab, so the route guard does not send them back while the session refreshes.
const finished = new Set<string>()
export const rememberOnboarded = (userId: string) => { finished.add(userId) }

export const onboarded = (user: User | null) => Boolean(user && (user.user_metadata?.lumina_onboarded_at || finished.has(user.id)))

/** Records that the account has finished the welcome flow, so it is not shown again on any device. */
export async function markOnboarded(userId: string) {
  const { error } = await supabase.auth.updateUser({ data: { lumina_onboarded_at: new Date().toISOString() } })
  if (error) throw error
  rememberOnboarded(userId)
}

/** First-run: a signed-in account with no organisation that has not finished or skipped the welcome flow. */
export function needsWelcome(user: User | null, ready: boolean, organisations: number) {
  return Boolean(user) && ready && organisations === 0 && !onboarded(user)
}
