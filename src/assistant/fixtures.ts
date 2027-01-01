/**
 * Two synthetic demonstration workspaces for the Lumina AI Assistant.
 *
 * Both organisations are fictional. Every figure is an illustrative assumption
 * written for demonstration and testing. They are stored in the same dossier and
 * version-packet format that the workspaces save, so the assistant reads them
 * through the same parsers and engines as real customer records.
 *
 * The two workspaces differ on purpose: the same question asked of each must
 * produce different calculated answers.
 */
import type { Project } from '../pages/EnterpriseWorkspaceData'

export const DEMO_PROVENANCE = 'Synthetic demonstration data. Fictional organisation. Not observed business evidence.'

type Values = Record<string, unknown>
const packet = (pillar: 'strategy' | 'risk' | 'finance', scenario: string, values: Values) =>
  JSON.stringify({ version: 1, pillar, scenario, values: { memo: '', sources: [], ...values } })

function dossier(id: string, organisation: string, scenario: string, pillar: 'strategy' | 'risk' | 'finance', values: Values, approvedOn: string): Project {
  return {
    id, name: `${organisation} ${pillar} model`, organization: organisation, scenarioId: scenario, status: 'Active', revision: 1,
    evidence: [{ id: id + '-v1', title: 'Lumina ' + pillar + ' model v1', url: '', notes: packet(pillar, scenario, values), added: approvedOn + 'T09:00:00.000Z' }],
    history: [{ date: approvedOn, event: 'Version approved' }],
  }
}

const control = (id: string, description: string, owner: string, operating: 'Effective' | 'Partially effective' | 'Ineffective' | 'Not assessed', lastTested: string) =>
  ({ id, description, type: 'Preventive' as const, owner, design: 'Effective' as const, operating, lastTested })

interface RiskSeed { id: string; ref: string; title: string; category: string; owner: string; inherent: [number, number]; residual: [number, number]; target: [number, number]; reviewDate: string; controls: ReturnType<typeof control>[] }
const risk = (r: RiskSeed) => ({
  id: r.id, ref: r.ref, title: r.title, category: r.category, businessUnit: '', objective: '', cause: '', event: r.title, consequence: '', owner: r.owner,
  inherent: { l: r.inherent[0], i: r.inherent[1] }, residual: { l: r.residual[0], i: r.residual[1] }, target: { l: r.target[0], i: r.target[1] },
  velocity: 'Moderate', proximity: '3 to 12 months', treatment: 'Reduce', status: 'Open', reviewDate: r.reviewDate, controls: r.controls, history: [],
})

// ---------- Calder Instruments: disciplined expansion into Germany ----------
const CALDER = 'Calder Instruments (synthetic)'
const CALDER_SCENARIO = 'demo-calder-germany'
const calder: Project[] = [
  dossier('demo-calder-strategy', CALDER, CALDER_SCENARIO, 'strategy', {
    1: [
      { id: 'c-o1', name: 'Organic subsidiary in Munich', attractiveness: 4, capability: 4, feasibility: 3, evidence: 'Illustrative distributor survey' },
      { id: 'c-o2', name: 'Joint venture with a regional distributor', attractiveness: 4, capability: 3, feasibility: 4, evidence: 'Illustrative partner shortlist' },
      { id: 'c-o3', name: 'Acquire a local sensor maker', attractiveness: 5, capability: 2, feasibility: 2, evidence: 'Illustrative target screen' },
    ],
    7: 40,
  }, '2026-12-10'),
  dossier('demo-calder-risk', CALDER, CALDER_SCENARIO, 'risk', {
    limit: 9,
    register: {
      defaultLimit: 9, limits: { Compliance: 6 },
      risks: [
        risk({ id: 'c-r1', ref: 'R-001', title: 'Product certification delayed', category: 'Compliance', owner: 'Head of Quality', inherent: [4, 4], residual: [2, 3], target: [2, 2], reviewDate: '2027-03-31', controls: [control('c-c1', 'Pre-assessment with notified body', 'Head of Quality', 'Effective', '2026-10-15')] }),
        risk({ id: 'c-r2', ref: 'R-002', title: 'Distributor channel conflict', category: 'Strategic', owner: 'Commercial Director', inherent: [3, 3], residual: [2, 3], target: [2, 2], reviewDate: '2027-02-28', controls: [control('c-c2', 'Territory agreements', 'Commercial Director', 'Effective', '2026-11-01')] }),
        risk({ id: 'c-r3', ref: 'R-003', title: 'Euro revenue exposure', category: 'Financial', owner: 'Finance Director', inherent: [3, 3], residual: [2, 2], target: [2, 2], reviewDate: '2027-01-31', controls: [control('c-c3', 'Forward contracts for 60 percent of forecast receipts', 'Finance Director', 'Effective', '2026-12-01')] }),
      ],
    },
    quant: {
      currency: 'GBP', runs: 10000, seed: 20261215, correlation: 0, confidence: 0.95, stress: { frequencyFactor: 2, severityFactor: 1.5 },
      scenarios: [
        { id: 'c-q1', name: 'Certification delay', riskId: 'c-r1', basis: 'Illustrative assumption', frequency: 0.3, severity: { kind: 'Lognormal', p10: 0.1, p90: 0.8 }, treatment: null },
        { id: 'c-q2', name: 'Channel dispute', riskId: 'c-r2', basis: 'Illustrative assumption', frequency: 0.2, severity: { kind: 'Triangular', min: 0.05, mode: 0.2, max: 0.6 }, treatment: null },
      ],
    },
  }, '2026-12-11'),
  dossier('demo-calder-finance', CALDER, CALDER_SCENARIO, 'finance', {
    appraisal: {
      discountRate: 10, financeRate: 8, reinvestRate: 10, budget: 12, options: [],
      projects: [
        { id: 'c-p1', name: 'Organic subsidiary in Munich', flows: [-6, 1.2, 1.9, 2.4, 2.8, 3.1] },
        { id: 'c-p2', name: 'Joint venture with a regional distributor', flows: [-3.5, 0.9, 1.2, 1.4, 1.5, 1.6] },
        { id: 'c-p3', name: 'Acquire a local sensor maker', flows: [-11.5, 3.4, 3.8, 4.1, 4.3, 4.5] },
      ],
    },
  }, '2026-12-12'),
]

// ---------- Fenmoor Foods: turnaround under capital and liquidity pressure ----------
const FENMOOR = 'Fenmoor Foods (synthetic)'
const FENMOOR_SCENARIO = 'demo-fenmoor-turnaround'
const fenmoor: Project[] = [
  dossier('demo-fenmoor-strategy', FENMOOR, FENMOOR_SCENARIO, 'strategy', {
    1: [
      { id: 'f-o1', name: 'Close the loss-making chilled range', attractiveness: 3, capability: 5, feasibility: 5, evidence: 'Illustrative product margin review' },
      { id: 'f-o2', name: 'Automate the packing line', attractiveness: 3, capability: 3, feasibility: 3, evidence: 'Illustrative engineering quote' },
      { id: 'f-o3', name: 'Launch a direct-to-consumer channel', attractiveness: 5, capability: 2, feasibility: 2, evidence: 'Illustrative market sizing' },
    ],
    7: 60,
  }, '2026-12-14'),
  dossier('demo-fenmoor-risk', FENMOOR, FENMOOR_SCENARIO, 'risk', {
    limit: 9,
    register: {
      defaultLimit: 9, limits: { Financial: 8 },
      risks: [
        risk({ id: 'f-r1', ref: 'R-101', title: 'Covenant breach on the revolving facility', category: 'Financial', owner: 'Chief Financial Officer', inherent: [4, 5], residual: [4, 4], target: [2, 3], reviewDate: '2026-11-30', controls: [control('f-c1', 'Thirteen-week cash forecast', 'Treasury Manager', 'Partially effective', '2026-06-30')] }),
        risk({ id: 'f-r2', ref: 'R-102', title: 'Key retailer delists the core range', category: 'Strategic', owner: 'Commercial Director', inherent: [3, 5], residual: [3, 4], target: [2, 3], reviewDate: '2027-01-15', controls: [control('f-c2', 'Joint business plan reviews', 'Commercial Director', 'Ineffective', '2025-09-30')] }),
        risk({ id: 'f-r3', ref: 'R-103', title: 'Food safety recall', category: 'Operational', owner: '', inherent: [2, 5], residual: [2, 4], target: [1, 4], reviewDate: '2027-02-28', controls: [control('f-c3', 'HACCP verification', 'Technical Manager', 'Not assessed', '')] }),
      ],
    },
    quant: {
      currency: 'GBP', runs: 10000, seed: 20270122, correlation: 0.3, confidence: 0.95, stress: { frequencyFactor: 2, severityFactor: 1.5 },
      scenarios: [
        { id: 'f-q1', name: 'Covenant breach', riskId: 'f-r1', basis: 'Illustrative assumption', frequency: 0.5, severity: { kind: 'Lognormal', p10: 0.5, p90: 3 }, treatment: { cost: 0.3, frequencyFactor: 0.5, severityFactor: 1 } },
        { id: 'f-q2', name: 'Retailer delisting', riskId: 'f-r2', basis: 'Illustrative assumption', frequency: 0.4, severity: { kind: 'Triangular', min: 0.4, mode: 1.2, max: 4 }, treatment: null },
        { id: 'f-q3', name: 'Product recall', riskId: 'f-r3', basis: 'Illustrative assumption', frequency: 0.1, severity: { kind: 'Lognormal', p10: 0.3, p90: 2.5 }, treatment: null },
      ],
    },
  }, '2026-12-15'),
  dossier('demo-fenmoor-finance', FENMOOR, FENMOOR_SCENARIO, 'finance', {
    appraisal: {
      discountRate: 12, financeRate: 11, reinvestRate: 12, budget: 5, options: [],
      projects: [
        { id: 'f-p1', name: 'Close the loss-making chilled range', flows: [-0.8, 0.6, 0.7, 0.7, 0.7] },
        { id: 'f-p2', name: 'Automate the packing line', flows: [-3.2, 0.5, 0.9, 1.1, 1.2, 1.2] },
        { id: 'f-p3', name: 'Launch a direct-to-consumer channel', flows: [-2.5, -0.6, 0.4, 1.4, 2.2] },
      ],
    },
  }, '2026-12-16'),
]

export interface DemoWorkspace { id: string; organisation: string; scenarioId: string; summary: string; records: Project[] }

export const DEMO_WORKSPACES: DemoWorkspace[] = [
  { id: 'calder', organisation: CALDER, scenarioId: CALDER_SCENARIO, summary: 'Market entry into Germany with three alternative routes.', records: calder },
  { id: 'fenmoor', organisation: FENMOOR, scenarioId: FENMOOR_SCENARIO, summary: 'Turnaround under covenant and liquidity pressure.', records: fenmoor },
]

export const demoWorkspace = (id: string) => DEMO_WORKSPACES.find(w => w.id === id) ?? null
