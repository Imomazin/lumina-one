// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { CASE_LIBRARY } from '@lumina/cases'
import { DecisionWorkbench } from './DecisionWorkbench'

describe('Decision workbench', () => {
  it('recomputes a changed constraint as a new revision without mutating the frozen case', () => {
    const startingBudget = CASE_LIBRARY[0].parameters.capitalBudget
    render(<MemoryRouter><DecisionWorkbench /></MemoryRouter>)
    const budget = screen.getByLabelText(/Capital budget/)
    fireEvent.change(budget, { target: { value: String(startingBudget / 2) } })
    fireEvent.click(screen.getByRole('button', { name: 'Recalculate all three modules' }))
    const history = screen.getByLabelText('Revision history') as HTMLSelectElement
    expect(history.options.length).toBe(2)
    expect(history.value).toBe('1')
    expect(CASE_LIBRARY[0].parameters.capitalBudget).toBe(startingBudget)
    fireEvent.change(history, { target: { value: '0' } })
    expect(history.value).toBe('0')
  })

  it('refuses to record an unchanged revision', () => {
    render(<MemoryRouter><DecisionWorkbench /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Recalculate all three modules' }))
    expect(screen.getByRole('alert').textContent).toContain('Change an assumption')
    expect((screen.getByLabelText('Revision history') as HTMLSelectElement).options.length).toBe(1)
  })
})
