import { describe, expect, it } from 'vitest'
import { readAuthReturn, safeNext, SIGN_IN_RETURN } from './authReturn'

describe('readAuthReturn', () => {
  it('recognises a successful sign-in link', () => {
    expect(readAuthReturn('#access_token=a&refresh_token=b&expires_in=3600&token_type=bearer&type=magiclink')).toEqual({ kind: 'session' })
  })
  it('explains an expired or used link', () => {
    const r = readAuthReturn('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')
    expect(r).toEqual({ kind: 'error', message: expect.stringContaining('expired or was already used') as string })
  })
  it('treats unknown errors as an unusable link without echoing the raw description', () => {
    const r = readAuthReturn('', '?error=server_error&error_description=<script>')
    expect(r.kind).toBe('error')
    expect(JSON.stringify(r)).not.toContain('<script>')
  })
  it('ignores an invitation code or an anchor', () => {
    expect(readAuthReturn('#' + 'a'.repeat(64))).toEqual({ kind: 'none' })
    expect(readAuthReturn('#engines')).toEqual({ kind: 'none' })
  })
})

describe('safeNext', () => {
  it('keeps same-site paths', () => expect(safeNext('/app/risk-studio?tab=1')).toBe('/app/risk-studio?tab=1'))
  it('refuses other sites and odd forms', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'app', '', null]) expect(safeNext(bad)).toBe(SIGN_IN_RETURN)
  })
})
