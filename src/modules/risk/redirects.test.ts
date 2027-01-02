import { describe, expect, it } from 'vitest'
import { legacyRiskTarget } from './redirects'

describe('legacy risk redirects', () => {
  it('sends each old address to the page that replaced it', () => {
    expect(legacyRiskTarget('/app/risk')).toBe('/app/risk-studio')
    expect(legacyRiskTarget('/app/risk/')).toBe('/app/risk-studio')
    expect(legacyRiskTarget('/app/risk/register')).toBe('/app/risk-studio/register')
    expect(legacyRiskTarget('/app/risk/alerts')).toBe('/app/risk-studio/indicators')
    expect(legacyRiskTarget('/app/risk/analytics/x')).toBe('/app/risk-studio/quantitative')
    expect(legacyRiskTarget('/app/risk/ai-coach')).toBe('/app/risk-studio')
  })
})
