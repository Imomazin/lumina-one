/**
 * The workspace an assistant request may read.
 *
 * A context is built on the server for one request. Cloud records are read with
 * the signed-in user's own access token, so row-level security decides what is
 * visible. Demonstration records come from the synthetic fixtures. Guest
 * records come from the requesting browser and are labelled as unverified.
 */
import type { Project } from '../pages/EnterpriseWorkspaceData'
import { parseVersion } from '../pages/checkpoints'
import { deriveOutput, versionLabel, type Pillar, type PillarOutput, type VersionState } from '../core/pillarOutputs'

export type DatasetKind = 'demo' | 'guest' | 'cloud'

export interface WorkspaceContext {
  dataset: DatasetKind
  /** Human label for the dataset, shown in every tool result. */
  label: string
  organisation: string
  scenarioId: string | null
  records: Project[]
  /** Fixed evaluation date so repeated questions give the same answer within a request. */
  asOf: Date
}

export interface LoadedPillar {
  pillar: Pillar
  state: VersionState
  dossierId: string
  evidenceId: string
  dossierName: string
  savedAt: string
  values: Record<string, unknown>
  output: PillarOutput
}

const stateOf = (status: Project['status']): VersionState => status === 'Active' ? 'Approved' : status === 'Closed' ? 'Superseded' : 'Awaiting approval'

/** Approved version of a pillar for the context's scenario, else the newest version awaiting approval. Superseded versions are never used. */
export function loadPillar(ctx: WorkspaceContext, pillar: Pillar): LoadedPillar | null {
  const found: LoadedPillar[] = []
  for (const record of ctx.records) {
    if (record.scenarioId !== ctx.scenarioId) continue
    for (const item of record.evidence) {
      if (item.title !== versionLabel(pillar)) continue
      try {
        const parsed = parseVersion(item.notes)
        if (parsed.pillar !== pillar || parsed.scenario !== ctx.scenarioId) continue
        found.push({
          pillar, state: stateOf(record.status), dossierId: record.id, evidenceId: item.id, dossierName: record.name,
          savedAt: item.added ?? '', values: parsed.values, output: deriveOutput(pillar, parsed.values, ctx.asOf),
        })
      } catch { /* invalid packets are skipped, as in the workspaces */ }
    }
  }
  found.sort((a, b) => b.savedAt.localeCompare(a.savedAt))
  return found.find(v => v.state === 'Approved') ?? found.find(v => v.state === 'Awaiting approval') ?? null
}

/** Scenario identifiers that hold at least one pillar version. */
export function scenariosIn(records: Project[]): string[] {
  const ids = new Set<string>()
  for (const r of records) if (r.scenarioId && r.evidence.some(e => /^Lumina (strategy|risk|finance) model v1$/.test(e.title))) ids.add(r.scenarioId)
  return [...ids].sort()
}
