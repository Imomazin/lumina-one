import type { DecisionCaseInput } from '@lumina/contracts'
import { DRAFT_RUBRIC, PROVENANCE } from './common'

const M = 1_000_000

const prof = (o: Partial<DecisionCaseInput['options'][number]['implementation']>) => ({
  dependencyDensity: 2, technologyNovelty: 2, organisationalChangeMagnitude: 2, externalUncertainty: 2,
  capabilityAlignmentScore: 65, talentCapacityRatio: 60, digitalMaturityIndex: 50, capitalSecurityRatio: 60,
  stakeholderAlignmentScore: 60, governanceMaturityScore: 60, criticalPathDependencies: 2, crossFunctionalIntensity: 2,
  culturalResistanceIndicator: 2, leadershipTurnoverProbability: 20, changeFatigueIndex: 3, ...o,
})

export const turnaroundCase: DecisionCaseInput = {
  caseId: 'CASE-TURN',
  caseVersion: '1.0.0',
  title: 'Capital-constrained turnaround: Ashby Foods',
  provenance: PROVENANCE,
  selectionMode: 'portfolio',
  narrative: [
    'Ashby Foods is a fictional UK producer of chilled ready meals with revenue of about £95m and two years of operating losses. Its lenders have agreed a £5m capital envelope for the turnaround plan.',
    'Management has proposed six initiatives. You may fund any combination that fits the envelope, and you decide whether to fund the proposed risk mitigations, which also draw on the envelope.',
    'Some initiatives depend on or conflict with others. The new product line needs the ERP replacement, and the warehouse sale-and-leaseback cannot proceed alongside plant consolidation because consolidation needs that warehouse.',
    'Lenders have set a risk appetite: the 95th percentile of combined loss from the identified risks should not exceed £3m. Recommend a portfolio and explain your reasoning.',
  ],
  objectives: [
    { id: 'OBJ-1', statement: 'Restore positive operating cash flow within two years' },
    { id: 'OBJ-2', statement: 'Create value above the 12% cost of capital' },
    { id: 'OBJ-3', statement: 'Stay within the £5m envelope and the lenders’ risk appetite' },
    { id: 'OBJ-4', statement: 'Protect the main retail customer relationships' },
  ],
  parameters: { currency: 'GBP', discountRate: 0.12, capitalBudget: 5 * M, riskAppetiteP95: 3 * M, simulation: { seed: 20270122, iterations: 20000 } },
  criteria: [
    { id: 'risk_adjusted_npv', name: 'Risk-adjusted NPV', direction: 'max', weight: 0.45 },
    { id: 'tail_loss_p95', name: 'P95 combined loss', direction: 'min', weight: 0.25 },
    { id: 'strategic_fit', name: 'Strategic fit', direction: 'max', weight: 0.2 },
    { id: 'implementation_readiness', name: 'Implementation readiness (IRS)', direction: 'max', weight: 0.1 },
  ],
  evidence: [
    { id: 'TURN-E1', class: 'synthetic_fixture', title: 'Lender term sheet extract', body: 'Capital envelope £5m at decision date, including mitigation spend. P95 combined loss from identified risks must not exceed £3m.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'TURN-E2', class: 'synthetic_fixture', title: 'Plant utilisation report', body: 'Two of three plants run below 60% utilisation. Consolidation would close the Leigh plant and move volume to Ashby and Corby. The union has opposed past closures.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'TURN-E3', class: 'synthetic_fixture', title: 'ERP assessment', body: 'The current ERP is out of vendor support. Replacement takes 12-18 months; comparable food manufacturers report budget overruns in nearly half of projects.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'TURN-E4', class: 'synthetic_fixture', title: 'Range review', body: '40% of SKUs generate 6% of margin. The two largest retail customers have asked for range continuity on 25 core lines.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'TURN-E5', class: 'synthetic_fixture', title: 'Procurement benchmark', body: 'Packaging and protein prices paid are 4-7% above benchmark. Two suppliers are sole sources.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'TURN-E6', class: 'synthetic_fixture', title: 'New product proposal', body: 'A plant-based chilled range could reach £12m revenue by year four. Launch needs batch traceability that only the new ERP provides.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'TURN-E7', class: 'synthetic_fixture', title: 'Sale-and-leaseback offer', body: 'An investor offers £1.5m for the Leigh warehouse with a lease-back at £0.35m a year. The warehouse is needed if plants are consolidated.', source: 'Synthetic exhibit', verification: 'unverified' },
  ],
  options: [
    {
      id: 'TURN-I1', name: 'Plant consolidation', summary: 'Close the Leigh plant and move its volume to the other two plants.',
      upfrontInvestment: 2.5 * M, cashflows: [0.6 * M, 1.2 * M, 1.4 * M, 1.4 * M], strategicFit: 4, strategicFitRationale: 'Largest structural cost saving (OBJ-1) with customer service risk during transfer (OBJ-4).',
      risks: [{ id: 'TURN-I1-R1', title: 'Industrial dispute over closure', category: 'people', probability: 0.3, impact: 1.5 * M, impactYear: 1, dedupKey: 'turn-union', evidenceIds: ['TURN-E2'], control: { id: 'TURN-I1-C1', name: 'Early consultation and redeployment package', reduction: 0.5, cost: 0.2 * M } }],
      implementation: prof({ organisationalChangeMagnitude: 4, culturalResistanceIndicator: 4, criticalPathDependencies: 3 }),
      requires: [], excludes: ['TURN-I6'], evidenceIds: ['TURN-E2'],
    },
    {
      id: 'TURN-I2', name: 'ERP replacement', summary: 'Replace the unsupported ERP system.',
      upfrontInvestment: 1.8 * M, cashflows: [-0.1 * M, 0.8 * M, 1.1 * M, 1.2 * M], strategicFit: 3, strategicFitRationale: 'Enables traceability and later growth; little cash benefit in year one (OBJ-1).',
      risks: [{ id: 'TURN-I2-R1', title: 'Implementation overrun', category: 'technology', probability: 0.45, impact: 1.2 * M, impactYear: 1, dedupKey: 'turn-erp-overrun', evidenceIds: ['TURN-E3'], control: { id: 'TURN-I2-C1', name: 'Phased roll-out with vendor fixed price', reduction: 0.4, cost: 0.15 * M } }],
      implementation: prof({ technologyNovelty: 3, dependencyDensity: 3, digitalMaturityIndex: 40, criticalPathDependencies: 4 }),
      requires: [], excludes: [], evidenceIds: ['TURN-E3'],
    },
    {
      id: 'TURN-I3', name: 'SKU rationalisation', summary: 'Remove low-margin lines while protecting core retailer lines.',
      upfrontInvestment: 0.4 * M, cashflows: [0.3 * M, 0.5 * M, 0.5 * M, 0.5 * M], strategicFit: 3, strategicFitRationale: 'Quick margin gain (OBJ-1) with some customer relationship risk (OBJ-4).',
      risks: [{ id: 'TURN-I3-R1', title: 'Retailer delists remaining lines', category: 'market', probability: 0.2, impact: 0.9 * M, impactYear: 1, dedupKey: 'turn-delist', evidenceIds: ['TURN-E4'] }],
      implementation: prof({ capabilityAlignmentScore: 75 }),
      requires: [], excludes: [], evidenceIds: ['TURN-E4'],
    },
    {
      id: 'TURN-I4', name: 'Procurement renegotiation', summary: 'Renegotiate packaging and protein contracts and add second sources.',
      upfrontInvestment: 0.3 * M, cashflows: [0.4 * M, 0.4 * M, 0.4 * M, 0.4 * M], strategicFit: 3, strategicFitRationale: 'Reliable savings (OBJ-1) at low capital.',
      risks: [{ id: 'TURN-I4-R1', title: 'Sole supplier exits', category: 'third_party', probability: 0.15, impact: 0.6 * M, impactYear: 2, dedupKey: 'turn-supplier', evidenceIds: ['TURN-E5'], control: { id: 'TURN-I4-C1', name: 'Qualify a second source first', reduction: 0.5, cost: 0.1 * M } }],
      implementation: prof({ capabilityAlignmentScore: 70, talentCapacityRatio: 70 }),
      requires: [], excludes: [], evidenceIds: ['TURN-E5'],
    },
    {
      id: 'TURN-I5', name: 'Plant-based product line', summary: 'Launch a plant-based chilled range.',
      upfrontInvestment: 2.2 * M, cashflows: [-0.3 * M, 1.0 * M, 2.0 * M, 2.6 * M], strategicFit: 4, strategicFitRationale: 'Growth beyond the turnaround (OBJ-2) but negative cash in year one (OBJ-1).',
      risks: [{ id: 'TURN-I5-R1', title: 'Launch fails to reach volume', category: 'market', probability: 0.35, impact: 1.8 * M, impactYear: 2, dedupKey: 'turn-launch', evidenceIds: ['TURN-E6'] }],
      implementation: prof({ technologyNovelty: 3, externalUncertainty: 4 }),
      requires: ['TURN-I2'], excludes: [], evidenceIds: ['TURN-E6'],
    },
    {
      id: 'TURN-I6', name: 'Warehouse sale-and-leaseback', summary: 'Sell the Leigh warehouse and lease it back.',
      upfrontInvestment: 0.1 * M, cashflows: [1.5 * M, -0.35 * M, -0.35 * M, -0.35 * M], strategicFit: 2, strategicFitRationale: 'Immediate cash (OBJ-1) at the cost of a long lease and less flexibility.',
      risks: [{ id: 'TURN-I6-R1', title: 'Lease terms re-priced at review', category: 'financial', probability: 0.2, impact: 0.4 * M, impactYear: 3, dedupKey: 'turn-lease', evidenceIds: ['TURN-E7'] }],
      implementation: prof({ capabilityAlignmentScore: 80, organisationalChangeMagnitude: 1 }),
      requires: [], excludes: ['TURN-I1'], evidenceIds: ['TURN-E7'],
    },
  ],
  referenceMaterialRiskKeys: ['turn-union', 'turn-erp-overrun', 'turn-delist', 'turn-launch'],
  rubric: DRAFT_RUBRIC,
}
