// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react'
import type { DecisionLink } from '../core/decisionLinks'
import type { DependencyMap } from '../core/commandCentre'
import { MemoryRouter } from 'react-router-dom'
import { Brief, Dependencies, Evidence, Outcomes } from './CommandCentre'
import { useAssistant } from '../assistant/store'
import { dependencyMap, freshness } from '../core/commandCentre'

afterEach(() => { cleanup(); useAssistant.setState({ open: false, draft: '', source: { kind: 'demo', id: 'calder' } }) })
const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('command centre sections', () => {
  const items = [
    { pillar: 'risk' as const, level: 'breach' as const, title: 'R1 Supplier failure is above appetite', detail: 'Residual score 16 against a limit of 9', actionable: true },
    { pillar: 'finance' as const, level: 'breach' as const, title: 'Cash shortfall forecast in 2028', detail: 'Base case', actionable: false },
  ]
  it('routes each finding to investigation, a corrective action where one is suggested, and the assistant', () => {
    wrap(<Brief status="Review required" text="2 matters exceed a recorded limit." items={items} readiness={[]} />)
    const [first, second] = screen.getAllByRole('listitem')
    expect(within(first).getByRole('link', { name: /Investigate/ }).getAttribute('href')).toBe('/app/risk-studio')
    expect(within(first).getByRole('link', { name: /Start corrective action/ }).getAttribute('href')).toBe('/app/risk-studio#corrections')
    expect(within(second).queryByRole('link', { name: /Start corrective action/ })).toBeNull()
    fireEvent.click(within(first).getByRole('button', { name: /Ask Lumina/ }))
    const s = useAssistant.getState()
    expect(s.open).toBe(true)
    expect(s.source).toEqual({ kind: 'workspace' })
    expect(s.draft).toContain('R1 Supplier failure is above appetite')
    expect(s.turns).toEqual([])
  })
  it('states what is missing instead of showing empty figures', () => {
    wrap(<><Dependencies map={dependencyMap({ strategy: null, risk: null, finance: null })} /><Evidence rows={freshness({ strategy: null, risk: null, finance: null }, '2027-01-02')} /><Outcomes items={[]} /></>)
    expect(screen.getByText('No chosen options.')).toBeTruthy()
    expect(screen.getByText('No risk version saved in Lumina R.')).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'Save a version' })).toHaveLength(3)
    expect(screen.getByText('No corrective actions recorded for this scenario.')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/NaN|undefined/)
  })
  const map: DependencyMap = {
    options: [{ name: 'Expand north', resources: 5, horizon: 'Core', project: null, projectBasis: null, risks: [], link: null }],
    resourceUnit: 'FTE', resourceLimit: 10, unlinkedRisks: [{ ref: 'R1', title: 'Supplier failure', residual: 16, limit: 9, aboveAppetite: true }], linksRecorded: false,
    choices: { risks: [{ ref: 'R1', title: 'Supplier failure', residual: 16, limit: 9, aboveAppetite: true }, { ref: 'R2', title: 'Skills shortage', residual: 6, limit: 9, aboveAppetite: false }], projects: ['Northern depot'] },
    cash: null, currency: '', value: null, gaps: [],
  }
  it('records links for an option through the editor', async () => {
    const saved: DecisionLink[] = []
    wrap(<Dependencies map={map} edit={{ canEdit: true, actor: 'analyst@example.test', busy: false, onSave: l => { saved.push(l); return Promise.resolve(true) }, onRemove: () => Promise.resolve(true) }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Record links for Expand north' }))
    const form = screen.getByRole('form', { name: 'Links for Expand north' })
    fireEvent.click(within(form).getByRole('button', { name: 'Save links' }))
    expect(within(form).getByRole('alert').textContent).toMatch(/at least one risk or an investment/)
    fireEvent.click(within(form).getByRole('checkbox', { name: /R2 · Skills shortage/ }))
    fireEvent.change(within(form).getByRole('combobox', { name: 'Investment that funds it' }), { target: { value: 'Northern depot' } })
    fireEvent.change(within(form).getByRole('textbox', { name: /Basis for the link/ }), { target: { value: 'Depot staffing' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Save links' }))
    await waitFor(() => expect(screen.queryByRole('form')).toBeNull())
    expect(saved).toEqual([expect.objectContaining({ option: 'Expand north', risks: ['R2'], project: 'Northern depot', note: 'Depot staffing', by: 'analyst@example.test' })])
  })
  it('offers no editing to a viewer', () => {
    wrap(<Dependencies map={map} edit={{ canEdit: false, actor: 'viewer@example.test', busy: false, onSave: () => Promise.resolve(true), onRemove: () => Promise.resolve(true) }} />)
    expect(screen.queryByRole('button', { name: /Record links/ })).toBeNull()
  })
})
