/**
 * In-memory conversation state shared by the assistant drawer and the full workspace.
 * Deliberately not persisted: answers can contain confidential workspace figures.
 */
import { create } from 'zustand'
import type { ClientEvent, Proposal, ToolResult } from './client'
import type { Usage } from './loop'

export interface ToolCall { id: string; name: string; input: unknown; result: ToolResult }
export interface Turn {
  id: string
  question: string
  answer: string
  provider: 'hosted' | 'local'
  dataset: string
  datasetLabel: string
  tools: ToolCall[]
  proposals: (Proposal & { decision?: 'Approved' | 'Dismissed' | 'Saved'; note?: string })[]
  notices: string[]
  untraced: string[]
  error: { code: string; message: string } | null
  usage: Usage | null
  model: string | null
  state: 'streaming' | 'done' | 'error'
}

/** A demonstration workspace, or the person's own workspace (cloud when signed in, this device otherwise). */
export type Source = { kind: 'demo'; id: string } | { kind: 'workspace' }

interface AssistantState {
  open: boolean
  source: Source
  provider: 'hosted' | 'local'
  consent: boolean
  turns: Turn[]
  /** A question placed in the input by another part of the product. It is never sent without the user pressing Ask. */
  draft: string
  setDraft: (q: string) => void
  setOpen: (open: boolean) => void
  setSource: (s: Source) => void
  setProvider: (p: 'hosted' | 'local') => void
  setConsent: (c: boolean) => void
  start: (t: Pick<Turn, 'id' | 'question' | 'provider'>) => void
  apply: (id: string, e: ClientEvent) => void
  decide: (turnId: string, proposalId: string, decision: 'Approved' | 'Dismissed' | 'Saved', note?: string) => void
  drop: (id: string) => void
  clear: () => void
}

const sameSource = (a: Source, b: Source) => a.kind === b.kind && (a.kind !== 'demo' || a.id === (b as { id: string }).id)

export const useAssistant = create<AssistantState>((set) => ({
  open: false,
  source: { kind: 'demo', id: 'calder' },
  provider: 'hosted',
  consent: false,
  turns: [],
  draft: '',
  setDraft: draft => set({ draft }),
  setOpen: open => set({ open }),
  setSource: source => set(s => sameSource(s.source, source) ? s : { source, turns: [], consent: source.kind === 'demo' ? s.consent : false }),
  setProvider: provider => set({ provider }),
  setConsent: consent => set({ consent }),
  start: t => set(s => ({ turns: [...s.turns, { ...t, answer: '', dataset: '', datasetLabel: '', tools: [], proposals: [], notices: [], untraced: [], error: null, usage: null, model: null, state: 'streaming' }] })),
  apply: (id, e) => set(s => ({ turns: s.turns.map(t => t.id !== id ? t : reduce(t, e)) })),
  decide: (turnId, proposalId, decision, note) => set(s => ({ turns: s.turns.map(t => t.id !== turnId ? t : { ...t, proposals: t.proposals.map(p => p.id === proposalId ? { ...p, decision, note } : p) }) })),
  drop: id => set(s => ({ turns: s.turns.filter(t => t.id !== id) })),
  clear: () => set({ turns: [] }),
}))

export function reduce(t: Turn, e: ClientEvent): Turn {
  switch (e.type) {
    case 'context': return { ...t, dataset: e.dataset, datasetLabel: e.label }
    case 'text': return { ...t, answer: t.answer + e.delta }
    case 'tool': return { ...t, tools: [...t.tools, { id: e.id, name: e.name, input: e.input, result: e.result }] }
    case 'proposal': return { ...t, proposals: [...t.proposals, e.proposal] }
    case 'notice': return { ...t, notices: [...t.notices, e.message] }
    case 'done': return { ...t, answer: e.answer || t.answer, untraced: e.untraced, usage: e.usage, model: e.model, state: 'done' }
    case 'error': return { ...t, error: { code: e.code, message: e.message }, state: 'error' }
  }
}

/** Opens the assistant on the user's own workspace with a question ready to review and send. */
export function askAboutWorkspace(question: string) {
  const s = useAssistant.getState()
  s.setSource({ kind: 'workspace' })
  s.setDraft(question)
  s.setOpen(true)
}
