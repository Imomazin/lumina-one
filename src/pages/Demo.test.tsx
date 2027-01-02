// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../auth/AuthContextData', () => { throw new Error('The demonstration must not load authentication or Supabase') })
vi.mock('../auth/useWorkspaceRecords', () => { throw new Error('The demonstration must not load workspace records') })

afterEach(() => vi.restoreAllMocks())

it('renders the whole demonstration with no network or storage access', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch')
  const get = vi.spyOn(Storage.prototype, 'getItem')
  const set = vi.spyOn(Storage.prototype, 'setItem')
  const { default: Demo } = await import('./Demo')
  render(<MemoryRouter><Demo /></MemoryRouter>)
  expect(screen.getByRole('note').textContent).toContain('Synthetic demonstration.')
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Fenmoor Foods (synthetic)')
  const report = screen.getByRole('region', { name: /Board report/ })
  expect(within(report).getByText('Review required.')).toBeTruthy()
  expect(within(report).getByText('Met and verified')).toBeTruthy()
  expect(within(report).getByText(/^Not met\. Reassess, next review 20 May 2027/)).toBeTruthy()
  expect(screen.getAllByLabelText(/Intervention lifecycle/)).toHaveLength(2)
  expect(fetchSpy).not.toHaveBeenCalled()
  expect(get).not.toHaveBeenCalled()
  expect(set).not.toHaveBeenCalled()
})
