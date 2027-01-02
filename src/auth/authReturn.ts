/**
 * Reads what Supabase puts in the URL when someone follows a sign-in link. With the implicit flow a successful link
 * returns tokens in the hash and a failed one returns error fields. Kept free of the Supabase client so public pages
 * can check cheaply and hand over to the app, which loads the client.
 */
export type AuthReturn = { kind: 'session' } | { kind: 'error'; message: string } | { kind: 'none' }

/** Where a sign-in link lands; the app route that is already on the Supabase redirect allowlist. */
export const SIGN_IN_RETURN = '/app/enterprise-workspace'

const messages: Record<string, string> = {
  otp_expired: 'That sign-in link has expired or was already used. Request a new one below.',
  access_denied: 'That sign-in link could not be used. Request a new one below.',
}

export function readAuthReturn(hash: string, search = ''): AuthReturn {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const query = new URLSearchParams(search.replace(/^\?/, ''))
  if (params.get('access_token') && params.get('refresh_token')) return { kind: 'session' }
  const code = params.get('error_code') || query.get('error_code') || params.get('error') || query.get('error')
  if (code) return { kind: 'error', message: messages[code] || messages.access_denied }
  return { kind: 'none' }
}

/** Only same-site paths, so a crafted link cannot send someone elsewhere after sign-in. */
export function safeNext(value: string | null | undefined, fallback = SIGN_IN_RETURN) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback
  return value
}
