export type EngineId = 'foresight' | 'strategy' | 'competition' | 'risk' | 'finance' | 'scenario' | 'decision' | 'resources' | 'execution' | 'innovation' | 'people' | 'sustainability' | 'governance' | 'learning' | 'ssi'
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
export interface ArtifactRef { id: string; revision: number }
export interface Evidence { source: string; retrievedAt: string; kind: 'user' | 'external' | 'synthetic'; url?: string }
export interface Artifact {
  id: string; workspaceId: string; engine: EngineId; schemaVersion: 1; revision: number;
  title: string; createdAt: string; inputs: ArtifactRef[]; evidence: Evidence[];
  assumptions: string[]; payload: Json; units: Record<string,string>;
}
export function publishArtifact(input: Omit<Artifact,'id'|'revision'|'createdAt'|'schemaVersion'>, ledger: readonly Artifact[]): Artifact {
  if (!input.workspaceId.trim() || !input.title.trim()) throw new Error('Workspace and title required')
  for (const ref of input.inputs) {
    if (!ledger.some(a => a.workspaceId === input.workspaceId && a.id === ref.id && a.revision === ref.revision)) throw new Error('Invalid upstream reference')
  }
  return structuredClone({...input,id:crypto.randomUUID(),revision:1,createdAt:new Date().toISOString(),schemaVersion:1 as const})
}
export function reviseArtifact(previous: Artifact, payload: Json, assumptions: string[], evidence: Evidence[]): Artifact {
  return structuredClone({...previous,payload,assumptions,evidence,revision:previous.revision+1,createdAt:new Date().toISOString()})
}
export function staleInputs(artifact: Artifact, ledger: readonly Artifact[]): ArtifactRef[] {
  return artifact.inputs.filter(ref => !ledger.some(a => a.workspaceId === artifact.workspaceId && a.id === ref.id && a.revision === ref.revision) || ledger.some(a => a.workspaceId === artifact.workspaceId && a.id === ref.id && a.revision > ref.revision))
}
export function importArtifact(source: Artifact, workspaceId: string): {reference: ArtifactRef; payload: Json} {
  if (source.workspaceId !== workspaceId) throw new Error('Cross-workspace import forbidden')
  return {reference:{id:source.id,revision:source.revision},payload:structuredClone(source.payload)}
}
