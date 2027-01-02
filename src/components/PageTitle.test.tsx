// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { PageTitle } from './PageTitle'

afterEach(() => { vi.restoreAllMocks(); document.title = 'Lumina ONE: strategy, risk and finance decisions' })

function at(path: string) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 20, width: 100 } as DOMRect)
  document.title = 'Lumina ONE: strategy, risk and finance decisions'
  return render(<MemoryRouter initialEntries={[path]}><PageTitle /><Routes><Route path="/" element={<h1>Home</h1>} /><Route path="/demo" element={<h1>Fenmoor Foods (synthetic)</h1>} /></Routes></MemoryRouter>)
}

it('titles a route after its main heading', () => {
  at('/demo')
  screen.getByRole('heading', { level: 1 })
  expect(document.title).toBe('Fenmoor Foods (synthetic) · Lumina ONE')
})

it('adds the current studio tab when it differs from the heading', () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 20, width: 100 } as DOMRect)
  render(<MemoryRouter initialEntries={['/app/risk-studio/register']}><PageTitle /><main><h1>Exposure &amp; controls</h1><nav><a href="/app/risk-studio" >Overview</a><a href="/app/risk-studio/register" aria-current="page">Register</a></nav></main></MemoryRouter>)
  expect(document.title).toBe('Register · Exposure & controls · Lumina ONE')
})

it('does not repeat the site name', () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 20, width: 100 } as DOMRect)
  render(<MemoryRouter initialEntries={['/login']}><PageTitle /><h1>Sign in to Lumina ONE</h1></MemoryRouter>)
  expect(document.title).toBe('Sign in to Lumina ONE')
})

it('keeps the site title on the landing page', () => {
  at('/')
  expect(document.title).toBe('Lumina ONE: strategy, risk and finance decisions')
})
