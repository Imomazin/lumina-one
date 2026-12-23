// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useWorkspaceRecords } from './useWorkspaceRecords'
import { actionAdapter, type Task } from '../pages/WorkflowStudioData'

vi.mock('./AuthContext', () => ({ supabase: {} }))
vi.mock('./OrganisationContext', () => ({ useOrganisation: () => ({ accountId: null, organisationId: null, scope: 'guest', canWrite: true, ready: true }) }))
afterEach(() => localStorage.clear())

const task = (id: string): Task => ({ id, title: id, owner: 'Owner', due: '2027-01-31', scenarioId: null, status: 'Open' })

it('keeps every record when guest saves run in sequence', async () => {
  const { result } = renderHook(() => useWorkspaceRecords(actionAdapter))
  await waitFor(() => expect(result.current.ready).toBe(true))
  await act(async () => {
    // Same render: the second and third saves would see a stale list without reading storage
    const save = result.current.save
    expect(await save(task('a'))).toBe(true)
    expect(await save(task('b'))).toBe(true)
    expect(await save(task('c'))).toBe(true)
  })
  const stored = JSON.parse(localStorage.getItem(actionAdapter.localKey) || '[]') as Task[]
  expect(stored.map(t => t.id)).toEqual(['a', 'b', 'c'])
  expect(result.current.records.map(t => t.id)).toEqual(['a', 'b', 'c'])
})
