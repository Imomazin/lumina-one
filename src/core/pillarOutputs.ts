/**
 * Lumina ONE reads pillar results only from saved pillar versions.
 *
 * A pillar version is a workspace dossier whose evidence holds a validated
 * version packet (see src/pages/checkpoints.ts). Dossier status carries the
 * governance state without a schema change:
 *   Draft  = saved version awaiting approval
 *   Active = approved version (at most one per pillar and scenario)
 *   Closed = superseded approved version, kept for history
 */
import type { Project } from '../pages/EnterpriseWorkspaceData'
import { parseVersion } from '../pages/checkpoints'
import { summariseExecution, type Execution, type ExecutionSummary } from './calc/execution'
import { summariseDiagnosis, diagnosisUsed, type Diagnosis, type DiagnosisSummary } from './calc/diagnosis'
import { summarisePortfolio, type Portfolio, type PortfolioSummary } from './calc/options'
import { summariseStatements, type StatementsModel, type StatementsSummary } from './calc/statements'
import { summarisePeriods } from './calc/periods'
import { summariseAnalysis } from './calc/sensitivity'
import { summariseVariance, type Budget, type VarianceSummary } from './calc/budget'
import { summariseAppraisal, type Appraisal, type AppraisalSummary } from './calc/appraisal'
import { summariseLedger, type Ledger, type LedgerSummary } from './calc/ledger'
import { runFinanceModel, financeInputsFromArray, financeDefaults, type FinanceInputs, type FinanceResult } from './calc/finance'
import { rankOpportunities, rankReversals, type Opportunity } from './calc/strategy'
import { summariseControls, emptyControls, type ControlRegister, type ControlSummary } from './calc/controls'
import { summariseIndicators, emptyIndicators, type Indicators, type IndicatorSummary } from './calc/indicators'
import { summariseIncidents, emptyIncidentLog, type IncidentLog, type IncidentSummary } from './calc/incidents'
import { headline, emptyQuant, type QuantModel, type QuantHeadline } from './calc/quantRisk'
import { summariseBowtie, emptyBowties, type Bowties, type BowtieSummary } from './calc/bowtie'
import { summarise, aboveAppetite, score, limitFor, type Register, type RegisterSummary } from './calc/risk'

export type Pillar = 'strategy' | 'risk' | 'finance'
export type VersionState = 'Approved' | 'Awaiting approval' | 'Superseded'

export const versionLabel = (pillar: string) => 'Lumina ' + pillar + ' model v1'

export interface Provenance {
  dossierId: string
  evidenceId: string
  name: string
  savedAt: string
  state: VersionState
  approvedAt: string | null
}

export interface StrategyOutput {
  pillar: 'strategy'
  marketWeight: number
  ranked: (Opportunity & { score: number })[]
  leader: string | null
  reversals: number[]
  /** Option portfolio in the same version, or null when none was started or it holds no options. */
  portfolio: PortfolioSummary | null
  /** Execution register in the same version, judged against `asOf`. Workflow completions are recorded in the register when it is opened. */
  execution: ExecutionSummary | null
  /** Strategic diagnosis in the same version, or null when nothing was entered. */
  diagnosis: DiagnosisSummary | null
}

export interface RiskOutput {
  pillar: 'risk'
  event: string
  /** False when the single-event bowtie still holds its untouched defaults. */
  bowtieUsed: boolean
  inherent: number
  residual: number
  limit: number
  withinAppetite: boolean
  controls: { total: number; verified: number; failed: number; unowned: number }
  /** Enterprise register held in the same version. Review dates are judged against `asOf`. */
  register: RegisterSummary & { asOf: string; aboveAppetiteRisks: { ref: string; title: string; residual: number; limit: number; owner: string }[]
    /** Every risk not closed, highest residual first. Derived when the version is read, so older versions have it too. */
    liveRisks?: { ref: string; title: string; residual: number; limit: number; aboveAppetite: boolean }[] }
  /** Bowtie analyses in the same version, judged against `register.asOf`. Absent in versions saved before bowties existed. */
  bowties?: (BowtieSummary & { windowMonths: number })[]
  /** Loss simulation re-run from the saved settings and seed; null when no scenarios. Absent in older versions. */
  quant?: QuantHeadline | null
  /** Control assurance register and key risk indicators, judged against `register.asOf`. Absent in older versions. */
  controlLibrary?: ControlSummary
  indicators?: IndicatorSummary
  incidents?: IncidentSummary
}

export interface FinanceOutput {
  pillar: 'finance'
  inputs: FinanceInputs
  result: FinanceResult
  /** False when the five-year model still holds its untouched starting values. */
  dcfUsed: boolean
  /** Three-statement forecast in the same version, or null when none was started. */
  statements: StatementsSummary | null
  /** Investment appraisal in the same version, or null when it holds no projects. */
  appraisal: AppraisalSummary | null
  /** Imported actuals in the same version, or null when none were imported. */
  actuals: LedgerSummary | null
  /** Budget held in the same version against those actuals, or null when no budget was set. */
  variance: VarianceSummary | null
}

export type PillarOutput = StrategyOutput | RiskOutput | FinanceOutput

export interface PillarVersion {
  provenance: Provenance
  output: PillarOutput
  memo: string
  sources: string[]
}

const stateOf = (status: Project['status']): VersionState =>
  status === 'Active' ? 'Approved' : status === 'Closed' ? 'Superseded' : 'Awaiting approval'

export function deriveOutput(pillar: Pillar, values: Record<string, unknown>, asOf: Date = new Date()): PillarOutput {
  if (pillar === 'strategy') {
    const items = values['1'] as Opportunity[]
    const marketWeight = values['7'] as number
    const ranked = rankOpportunities(items, marketWeight)
    const portfolio = values.portfolio as Portfolio | null
    const execution = values.execution as Execution | null
    const diagnosis = values.diagnosis as Diagnosis | null
    return { pillar, marketWeight, ranked, leader: ranked[0]?.name ?? null, reversals: rankReversals(items), portfolio: portfolio?.options.length ? summarisePortfolio(portfolio) : null, execution: execution && (execution.initiatives.length || execution.objectives.length) ? summariseExecution(execution, asOf.toISOString().slice(0, 10)) : null, diagnosis: diagnosis && diagnosisUsed(diagnosis) ? summariseDiagnosis(diagnosis, portfolio) : null }
  }
  if (pillar === 'risk') {
    const barriers = values['2'] as { status: string; owner: string }[]
    const inherent = (values['8'] as number) * (values['9'] as number)
    const residual = (values['10'] as number) * (values['11'] as number)
    const limit = values.limit as number
    const register = values.register as Register
    const bowties = (values.bowties ?? emptyBowties()) as Bowties
    return {
      quant: headline((values.quant ?? emptyQuant()) as QuantModel),
      controlLibrary: summariseControls((values.controls ?? emptyControls()) as ControlRegister, asOf),
      indicators: summariseIndicators((values.indicators ?? emptyIndicators()) as Indicators, asOf),
      incidents: summariseIncidents((values.incidents ?? emptyIncidentLog()) as IncidentLog, asOf),
      bowties: bowties.items.map(b => ({ ...summariseBowtie(b, asOf, bowties.windowMonths), windowMonths: bowties.windowMonths })),
      pillar, event: values['1'] as string, bowtieUsed: (values['1'] as string).trim() !== '' || barriers.length > 0, inherent, residual, limit, withinAppetite: residual <= limit,
      controls: {
        total: barriers.length,
        verified: barriers.filter(b => b.status === 'Verified').length,
        failed: barriers.filter(b => b.status === 'Failed').length,
        unowned: barriers.filter(b => !b.owner.trim()).length,
      },
      register: {
        ...summarise(register, asOf),
        asOf: asOf.toISOString(),
        aboveAppetiteRisks: register.risks.filter(r => aboveAppetite(register, r))
          .sort((a, b) => score(b.residual) - score(a.residual) || a.ref.localeCompare(b.ref))
          .map(r => ({ ref: r.ref, title: r.title, residual: score(r.residual), limit: limitFor(register, r.category), owner: r.owner })),
        liveRisks: register.risks.filter(r => r.status !== 'Closed')
          .sort((a, b) => score(b.residual) - score(a.residual) || a.ref.localeCompare(b.ref))
          .map(r => ({ ref: r.ref, title: r.title, residual: score(r.residual), limit: limitFor(register, r.category), aboveAppetite: aboveAppetite(register, r) })),
      },
    }
  }
  const raw = Array.from({ length: 11 }, (_, i) => values[String(i + 1)] as number)
  const inputs = financeInputsFromArray(raw)
  const statements = values.statements as StatementsModel | null
  const appraisal = values.appraisal as Appraisal
  const ledger = values.ledger as Ledger | null
  const budget = (values.budget ?? null) as Budget | null
  return {
    pillar, inputs, result: runFinanceModel(inputs),
    dcfUsed: raw.some((v, i) => v !== financeDefaults[i]),
    statements: statements ? { ...summariseStatements(statements), periods: summarisePeriods(statements), analysis: summariseAnalysis(statements) } : null,
    appraisal: appraisal.projects.length ? summariseAppraisal(appraisal) : null,
    actuals: ledger && ledger.balances.length ? summariseLedger(ledger) : null,
    variance: budget ? summariseVariance(budget, ledger) : null,
  }
}

/** All valid versions of one pillar for one scenario, newest first. Invalid packets are skipped and counted. */
export function pillarVersions(records: Project[], pillar: Pillar, scenarioId: string | null): { versions: PillarVersion[]; invalid: number } {
  const versions: PillarVersion[] = []
  let invalid = 0
  for (const record of records) {
    if (record.scenarioId !== scenarioId) continue
    for (const item of record.evidence) {
      if (item.title !== versionLabel(pillar)) continue
      try {
        const parsed = parseVersion(item.notes)
        if (parsed.pillar !== pillar || parsed.scenario !== scenarioId) { invalid++; continue }
        const approval = [...record.history].reverse().find(h => h.event.startsWith('Version approved'))
        versions.push({
          provenance: {
            dossierId: record.id, evidenceId: item.id, name: record.name, savedAt: (item as { added?: string }).added ?? '',
            state: stateOf(record.status), approvedAt: record.status === 'Active' ? approval?.date ?? null : null,
          },
          output: deriveOutput(pillar, parsed.values),
          memo: parsed.values.memo as string,
          sources: parsed.values.sources as string[],
        })
      } catch { invalid++ }
    }
  }
  versions.sort((a, b) => b.provenance.savedAt.localeCompare(a.provenance.savedAt))
  return { versions, invalid }
}

/** The approved version if one exists, otherwise the newest saved version (flagged as awaiting approval). */
export function currentVersion(records: Project[], pillar: Pillar, scenarioId: string | null): PillarVersion | null {
  const { versions } = pillarVersions(records, pillar, scenarioId)
  return versions.find(v => v.provenance.state === 'Approved') ?? versions.find(v => v.provenance.state === 'Awaiting approval') ?? null
}

/**
 * Returns the dossier changes needed to approve one version: the chosen dossier
 * becomes Active and any other Active version of the same pillar and scenario
 * becomes Closed. Records are not mutated.
 */
export function approvalChanges(records: Project[], pillar: Pillar, scenarioId: string | null, dossierId: string, at: string, by: string): Project[] {
  const label = versionLabel(pillar)
  const isVersion = (r: Project) => r.scenarioId === scenarioId && r.evidence.some(e => e.title === label)
  const target = records.find(r => r.id === dossierId && isVersion(r))
  if (!target) throw Error('Version not found for this pillar and scenario.')
  const superseded = records.filter(r => r.id !== dossierId && r.status === 'Active' && isVersion(r))
    .map(r => ({ ...r, status: 'Closed' as const, history: [...r.history, { date: at, event: 'Version superseded by ' + target.name }] }))
  return [...superseded, { ...target, status: 'Active', history: [...target.history, { date: at, event: 'Version approved by ' + by }] }]
}
