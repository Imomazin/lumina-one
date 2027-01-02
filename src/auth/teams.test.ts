import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '@supabase/supabase-js'

const db = vi.hoisted(() => ({ insert: vi.fn(), rpc: vi.fn(), updateUser: vi.fn() }))
vi.mock('./AuthContext', () => ({ supabase: { from: () => ({ insert: db.insert }), rpc: db.rpc, auth: { updateUser: db.updateUser } } }))
import { acceptInvitation, createOrganisation, isInviteCode, joinLink, markOnboarded, needsWelcome, newInviteCode, readableError } from './teams'

const user = (meta: Record<string, unknown> = {}) => ({ id: 'u1', user_metadata: meta }) as unknown as User
const user7 = { id: 'u7', user_metadata: {} } as unknown as User
beforeEach(() => { db.insert.mockReset(); db.rpc.mockReset(); db.updateUser.mockReset() })

describe('welcome rule', () => {
  it('shows once to a signed-in account with no organisation', () => expect(needsWelcome(user(), true, 0)).toBe(true))
  it('not for guests, accounts with organisations, finished accounts or while loading', () => {
    expect(needsWelcome(null, true, 0)).toBe(false)
    expect(needsWelcome(user(), true, 1)).toBe(false)
    expect(needsWelcome(user({ lumina_onboarded_at: '2027-01-02T10:00:00Z' }), true, 0)).toBe(false)
    expect(needsWelcome(user(), false, 0)).toBe(false)
  })
})

describe('invitations', () => {
  it('stores only the SHA-256 of a 64-character code', async () => {
    const { code, hash } = await newInviteCode()
    expect(isInviteCode(code)).toBe(true)
    expect(hash).toBe(createHash('sha256').update(code).digest('hex'))
    expect(hash).not.toBe(code)
  })
  it('puts the code in the link hash, never the query', () => {
    expect(joinLink('https://lumina.example', 'ab'.repeat(32))).toBe('https://lumina.example/join#' + 'ab'.repeat(32))
  })
  it('refuses a malformed code without calling the database', async () => {
    await expect(acceptInvitation('abc')).rejects.toThrow('not valid')
    expect(db.rpc).not.toHaveBeenCalled()
  })
  it('sends a well-formed code in lower case and returns the organisation', async () => {
    db.rpc.mockResolvedValue({ data: 'org-1', error: null })
    await expect(acceptInvitation(' ' + 'AB'.repeat(32) + ' ')).resolves.toBe('org-1')
    expect(db.rpc).toHaveBeenCalledWith('lumina_accept_invitation', { p_token: 'ab'.repeat(32) })
  })
  it('explains the database refusal in plain terms', () => {
    expect(readableError({ message: 'Invalid or unavailable invitation' })).toContain('sent to a different email address')
  })
})

describe('organisations and onboarding', () => {
  it('validates the name before writing', async () => {
    await expect(createOrganisation('  ', 'u1')).rejects.toThrow('Enter an organisation name')
    await expect(createOrganisation('x'.repeat(161), 'u1')).rejects.toThrow('160')
    expect(db.insert).not.toHaveBeenCalled()
  })
  it('creates with the caller as owner', async () => {
    db.insert.mockResolvedValue({ error: null })
    const id = await createOrganisation(' Calder Group ', 'u1')
    expect(db.insert).toHaveBeenCalledWith({ id, name: 'Calder Group', owner_id: 'u1' })
  })
  it('records completion in the account metadata', async () => {
    db.updateUser.mockResolvedValue({ error: null })
    await markOnboarded('u7')
    expect(db.updateUser).toHaveBeenCalledWith({ data: { lumina_onboarded_at: expect.any(String) as string } })
    expect(needsWelcome(user7, true, 0)).toBe(false)
  })
  it('maps rate limiting', () => expect(readableError(new Error('For security purposes, you can only request this after 52 seconds.'))).toBe('Too many requests. Wait a minute and try again.'))
})
