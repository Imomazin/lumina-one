import type { DecisionCaseInput } from '@lumina/contracts'
import { DRAFT_RUBRIC, PROVENANCE } from './common'

const M = 1_000_000

export const expansionCase: DecisionCaseInput = {
  caseId: 'CASE-EXP',
  caseVersion: '1.0.0',
  title: 'International market expansion: Halden Instruments enters Germany',
  provenance: PROVENANCE,
  selectionMode: 'single',
  narrative: [
    'Halden Instruments is a fictional UK manufacturer of precision measurement instruments with annual revenue of about £48m. Its board wants a first significant presence in Germany, the largest European market for its products.',
    'Four routes are on the table: build a German subsidiary organically, form a joint venture with an established German distributor, acquire a smaller German competitor or license the product range to a German manufacturer.',
    'The board has authorised up to £12m of capital at decision date for the investment and any risk mitigation that is bought with it. It has also set a risk appetite: the combined loss from the identified risks should not exceed £5m in a bad year, defined as the 95th percentile of simulated combined loss.',
    'You are asked to recommend one route, decide whether to fund its mitigation package and explain your reasoning to the board.',
  ],
  objectives: [
    { id: 'OBJ-1', statement: 'Establish a durable revenue base in Germany within five years' },
    { id: 'OBJ-2', statement: 'Create value above the 10% cost of capital' },
    { id: 'OBJ-3', statement: 'Stay within £12m of capital and the stated risk appetite' },
    { id: 'OBJ-4', statement: 'Keep control of customer relationships and the brand' },
  ],
  parameters: { currency: 'GBP', discountRate: 0.1, capitalBudget: 12 * M, riskAppetiteP95: 5 * M, simulation: { seed: 20261215, iterations: 20000 } },
  criteria: [
    { id: 'risk_adjusted_npv', name: 'Risk-adjusted NPV', direction: 'max', weight: 0.4 },
    { id: 'tail_loss_p95', name: 'P95 combined loss', direction: 'min', weight: 0.2 },
    { id: 'strategic_fit', name: 'Strategic fit', direction: 'max', weight: 0.25 },
    { id: 'implementation_readiness', name: 'Implementation readiness (IRS)', direction: 'max', weight: 0.15 },
  ],
  evidence: [
    { id: 'EXP-E1', class: 'synthetic_fixture', title: 'Market sizing note', body: 'German demand for laboratory and industrial precision instruments is estimated at £1.1bn a year, growing 3-4% a year. Halden products compete in a segment worth roughly £140m.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'EXP-E2', class: 'synthetic_fixture', title: 'Certification requirements', body: 'Two product families need re-certification by a German notified body. Typical lead time is 6-9 months; about one application in four is delayed by a further year.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'EXP-E3', class: 'synthetic_fixture', title: 'Distributor profile: Kessler Messtechnik', body: 'Established distributor with 30 field sales staff and existing customer contracts. Also distributes two competing ranges. Proposes a 50:50 joint venture with shared margin.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'EXP-E4', class: 'synthetic_fixture', title: 'Acquisition target summary: Brandt Sensorik', body: 'Competitor with £14m revenue, three customers accounting for 45% of sales and an ageing ERP system. Asking price implies £11.5m. Competition review is possible but unlikely to block.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'EXP-E5', class: 'synthetic_fixture', title: 'Licensing proposal', body: 'A German manufacturer offers to license and produce the range for a royalty. Halden would have no direct customer contact and limited control of quality and pricing.', source: 'Synthetic exhibit', verification: 'unverified' },
    { id: 'EXP-E6', class: 'synthetic_fixture', title: 'Board capital letter', body: 'Capital authorised for Germany is capped at £12m at decision date, including any risk mitigation bought up front. P95 combined loss must not exceed £5m.', source: 'Synthetic exhibit', verification: 'unverified' },
  ],
  options: [
    {
      id: 'EXP-O1', name: 'Organic subsidiary', summary: 'Open a German sales and service subsidiary and build the customer base directly.',
      upfrontInvestment: 6.0 * M, cashflows: [0.5 * M, 1.8 * M, 2.6 * M, 3.0 * M, 3.2 * M],
      strategicFit: 4, strategicFitRationale: 'Full control of customers and brand (OBJ-4) but slower revenue build (OBJ-1).',
      risks: [
        { id: 'EXP-O1-R1', title: 'Slow customer adoption', category: 'market', probability: 0.35, impact: 2.5 * M, impactYear: 2, dedupKey: 'exp-adoption', evidenceIds: ['EXP-E1'], control: { id: 'EXP-O1-C1', name: 'Reference-customer pilot programme', reduction: 0.4, cost: 0.3 * M } },
        { id: 'EXP-O1-R2', title: 'Certification delay', category: 'regulatory', probability: 0.25, impact: 1.2 * M, impactYear: 1, dedupKey: 'exp-cert', evidenceIds: ['EXP-E2'], control: { id: 'EXP-O1-C2', name: 'Early notified-body engagement', reduction: 0.5, cost: 0.15 * M } },
        { id: 'EXP-O1-R3', title: 'Failure to recruit a country manager', category: 'people', probability: 0.2, impact: 0.8 * M, impactYear: 1, dedupKey: 'exp-hire', evidenceIds: [] },
      ],
      implementation: { dependencyDensity: 3, technologyNovelty: 2, organisationalChangeMagnitude: 3, externalUncertainty: 4, capabilityAlignmentScore: 70, talentCapacityRatio: 55, digitalMaturityIndex: 65, capitalSecurityRatio: 80, stakeholderAlignmentScore: 75, governanceMaturityScore: 70, criticalPathDependencies: 4, crossFunctionalIntensity: 3, culturalResistanceIndicator: 2, leadershipTurnoverProbability: 15, changeFatigueIndex: 2 },
      requires: [], excludes: [], evidenceIds: ['EXP-E1', 'EXP-E2'],
    },
    {
      id: 'EXP-O2', name: 'Joint venture with distributor', summary: 'Form a 50:50 joint venture with Kessler Messtechnik, using its sales force and contracts.',
      upfrontInvestment: 3.5 * M, cashflows: [0.9 * M, 1.4 * M, 1.7 * M, 1.9 * M, 2.0 * M],
      strategicFit: 3, strategicFitRationale: 'Fast access to customers (OBJ-1) but shared control and a partner who also sells competing ranges (OBJ-4).',
      risks: [
        { id: 'EXP-O2-R1', title: 'Partner misalignment', category: 'third_party', probability: 0.3, impact: 1.8 * M, impactYear: 3, dedupKey: 'exp-partner', evidenceIds: ['EXP-E3'], control: { id: 'EXP-O2-C1', name: 'Detailed JV governance and exit agreement', reduction: 0.5, cost: 0.2 * M } },
        { id: 'EXP-O2-R2', title: 'Margin-sharing dispute', category: 'financial', probability: 0.2, impact: 0.9 * M, impactYear: 2, dedupKey: 'exp-margin', evidenceIds: ['EXP-E3'] },
        { id: 'EXP-O2-R3', title: 'Certification delay', category: 'regulatory', probability: 0.25, impact: 0.8 * M, impactYear: 1, dedupKey: 'exp-cert', evidenceIds: ['EXP-E2'] },
      ],
      implementation: { dependencyDensity: 4, technologyNovelty: 1, organisationalChangeMagnitude: 2, externalUncertainty: 3, capabilityAlignmentScore: 75, talentCapacityRatio: 70, digitalMaturityIndex: 60, capitalSecurityRatio: 85, stakeholderAlignmentScore: 60, governanceMaturityScore: 55, criticalPathDependencies: 5, crossFunctionalIntensity: 4, culturalResistanceIndicator: 3, leadershipTurnoverProbability: 20, changeFatigueIndex: 2 },
      requires: [], excludes: [], evidenceIds: ['EXP-E3'],
    },
    {
      id: 'EXP-O3', name: 'Acquire Brandt Sensorik', summary: 'Buy a smaller German competitor with an existing customer base and integrate it.',
      upfrontInvestment: 11.5 * M, cashflows: [3.4 * M, 3.8 * M, 4.1 * M, 4.3 * M, 4.5 * M],
      strategicFit: 5, strategicFitRationale: 'Immediate scale and full control (OBJ-1, OBJ-4) at the top of the capital range (OBJ-3).',
      risks: [
        { id: 'EXP-O3-R1', title: 'Integration overrun (operations register)', category: 'execution', probability: 0.4, impact: 3.0 * M, impactYear: 1, dedupKey: 'exp-integration', evidenceIds: ['EXP-E4'], control: { id: 'EXP-O3-C1', name: 'Dedicated integration office', reduction: 0.4, cost: 0.6 * M } },
        { id: 'EXP-O3-R1b', title: 'Integration cost overrun (finance register)', category: 'financial', probability: 0.4, impact: 3.0 * M, impactYear: 1, dedupKey: 'exp-integration', evidenceIds: ['EXP-E4'] },
        { id: 'EXP-O3-R2', title: 'Loss of key customers after change of ownership', category: 'market', probability: 0.25, impact: 4.0 * M, impactYear: 2, dedupKey: 'exp-customer-loss', evidenceIds: ['EXP-E4'], control: { id: 'EXP-O3-C2', name: 'Customer retention plan', reduction: 0.3, cost: 0.4 * M } },
        { id: 'EXP-O3-R3', title: 'Competition review delay', category: 'regulatory', probability: 0.15, impact: 1.0 * M, impactYear: 1, dedupKey: 'exp-antitrust', evidenceIds: ['EXP-E4'] },
      ],
      implementation: { dependencyDensity: 4, technologyNovelty: 3, organisationalChangeMagnitude: 5, externalUncertainty: 3, capabilityAlignmentScore: 60, talentCapacityRatio: 50, digitalMaturityIndex: 45, capitalSecurityRatio: 55, stakeholderAlignmentScore: 65, governanceMaturityScore: 60, criticalPathDependencies: 7, crossFunctionalIntensity: 5, culturalResistanceIndicator: 4, leadershipTurnoverProbability: 35, changeFatigueIndex: 3 },
      requires: [], excludes: [], evidenceIds: ['EXP-E4', 'EXP-E6'],
    },
    {
      id: 'EXP-O4', name: 'License the range', summary: 'License production and sale to a German manufacturer for a royalty.',
      upfrontInvestment: 0.8 * M, cashflows: [0.4 * M, 0.6 * M, 0.7 * M, 0.7 * M, 0.7 * M],
      strategicFit: 2, strategicFitRationale: 'Low capital and risk (OBJ-3) but no customer relationships or brand control (OBJ-1, OBJ-4).',
      risks: [
        { id: 'EXP-O4-R1', title: 'Intellectual property leakage', category: 'technology', probability: 0.1, impact: 2.0 * M, impactYear: 3, dedupKey: 'exp-ip', evidenceIds: ['EXP-E5'], control: { id: 'EXP-O4-C1', name: 'Contractual audit and termination rights', reduction: 0.3, cost: 0.1 * M } },
      ],
      implementation: { dependencyDensity: 2, technologyNovelty: 1, organisationalChangeMagnitude: 1, externalUncertainty: 2, capabilityAlignmentScore: 80, talentCapacityRatio: 85, digitalMaturityIndex: 70, capitalSecurityRatio: 95, stakeholderAlignmentScore: 50, governanceMaturityScore: 70, criticalPathDependencies: 1, crossFunctionalIntensity: 1, culturalResistanceIndicator: 2, leadershipTurnoverProbability: 5, changeFatigueIndex: 1 },
      requires: [], excludes: [], evidenceIds: ['EXP-E5'],
    },
  ],
  referenceMaterialRiskKeys: ['exp-adoption', 'exp-cert', 'exp-partner', 'exp-integration', 'exp-customer-loss'],
  rubric: DRAFT_RUBRIC,
  shock: {
    id: 'EXP-S1',
    title: 'Distributor launches a competing range',
    description: 'Six weeks after your decision, Kessler Messtechnik announces its own competing instrument range. Certification rules are also tightened, doubling the chance of delay.',
    changes: [
      { optionId: 'EXP-O2', field: 'risk.probability', riskId: 'EXP-O2-R1', value: 0.6 },
      { optionId: 'EXP-O2', field: 'cashflows', value: [0.6 * M, 1.0 * M, 1.2 * M, 1.4 * M, 1.5 * M] },
      { optionId: 'EXP-O1', field: 'risk.probability', riskId: 'EXP-O1-R2', value: 0.5 },
    ],
    evidenceIds: ['EXP-E3', 'EXP-E2'],
  },
}
