import { describe, expect, it } from 'vitest'
import { demoStory } from './story'

describe('synthetic end-to-end demonstration', () => {
  const story = demoStory()

  it('uses only the synthetic workspace, labelled as such', () => {
    expect(story.workspace.organisation).toContain('(synthetic)')
    expect(story.ctx.dataset).toBe('demo')
    for (const step of [story.strategy, story.risk, story.loss, story.finance]) {
      expect(step.provenance.dataset).toMatch(/^Synthetic demonstration data/)
      expect(step.provenance.versionState).toBe('Approved')
    }
  })

  it('takes every figure from the engines', () => {
    expect(story.finance.data.rationing).toMatchObject({ totalNpv: 1.427, chosen: ['Close the loss-making chilled range', 'Automate the packing line'] })
    expect(story.risk.data.risks.filter(r => r.aboveAppetite).map(r => r.ref)).toEqual(['R-101', 'R-102'])
    expect(story.loss.data.base.valueAtRisk).toBe(6.099)
    expect(story.findings.join(' ')).toContain('negative NPV of -0.322')
    expect(story.findings[0]).toContain('level at a 60% market weighting')
  })

  it('includes one verified success and one unsuccessful intervention', () => {
    const [covenant, retailer] = ['R-101', 'R-102'].map(ref => story.actions.find(a => a.plan.metric.startsWith(ref))!)
    expect(covenant.record.reviewState).toBe('Verified')
    expect(covenant.plan.reviews.map(r => r.actual)).toEqual([12, 8])
    expect(covenant.closed).toBe(true)
    expect(retailer.closed).toBe(false)
    expect(retailer.plan.reviews.map(r => r.actual)).toEqual([12, 12])
    expect(retailer.plan.reviews.every(r => r.next.trim())).toBe(true)
    for (const a of [covenant, retailer]) expect(a.plan.case?.options.length).toBeGreaterThanOrEqual(2)
  })

  it('reaches a board status that reflects the unresolved work', () => {
    expect(story.review.status).toBe('Review required')
    expect(story.review.issues.some(i => i.reason.includes('1 open action'))).toBe(true)
    expect(story.stale).toEqual([expect.stringContaining('R-101 was verified at 8')])
  })
})
