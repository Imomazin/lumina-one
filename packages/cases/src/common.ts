import type { DecisionCaseInput } from '@lumina/contracts'

export const PROVENANCE: DecisionCaseInput['provenance'] = {
  class: 'synthetic_fixture',
  author: 'Authored for the Lumina One research slice by Claude Code',
  created: '2026-12-15',
  reviewStatus: 'not reviewed',
  note: 'Fictional organisation, figures and evidence. Not observed data. Requires independent academic and expert review before use with participants.',
}

/** Draft rubric shared by both cases (version 0.1.0-draft); final rubric belongs to the research team. */
export const DRAFT_RUBRIC: DecisionCaseInput['rubric'] = {
  version: '0.1.0-draft',
  dimensions: [
    { id: 'alignment', name: 'Strategic alignment', description: 'Choice and reasoning address the stated objectives', anchors: { low: 'Objectives ignored or contradicted', mid: 'Some objectives addressed', high: 'All objectives addressed with explicit priorities' } },
    { id: 'feasibility', name: 'Constraint recognition', description: 'Choice respects the declared capital and risk-appetite constraints, or knowingly argues for relaxing them', anchors: { low: 'Constraints breached without acknowledgement', mid: 'Constraints mentioned but not checked', high: 'Constraints checked and trade-offs stated' } },
    { id: 'risk', name: 'Risk recognition', description: 'Material exposures identified and their consequences considered', anchors: { low: 'No material exposures named', mid: 'Some material exposures named', high: 'Material exposures named with mitigation or acceptance reasoning' } },
    { id: 'tradeoffs', name: 'Trade-off reasoning', description: 'Competing criteria weighed explicitly', anchors: { low: 'Single criterion only', mid: 'Several criteria listed but not weighed', high: 'Criteria weighed with reasons' } },
    { id: 'evidence', name: 'Evidence use', description: 'Exhibits referenced to support claims', anchors: { low: 'No exhibit referenced', mid: 'Exhibits referenced loosely', high: 'Specific exhibits support specific claims' } },
    { id: 'rationale', name: 'Rationale completeness', description: 'Assumptions, uncertainties and conditions for revisiting the decision are stated', anchors: { low: 'No assumptions stated', mid: 'Some assumptions stated', high: 'Assumptions, uncertainties and review triggers stated' } },
  ],
}

/** Rubric note: no dimension rewards agreement with any Lumina output. Scores apply equally to conditions A and D. */
export const RUBRIC_NOTE = 'No dimension awards credit for matching a Lumina ranking; conditions A and D are scored on the same rubric.'
