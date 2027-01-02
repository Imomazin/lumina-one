# Architecture

## Current shape
- One Vite and React application (`src/`) deployed on Vercel, with one serverless proxy for public sources (`api/intelligence.js`).
- Deterministic packages in `packages/` (contracts, engines, orchestrator, research, cases) used by the research edition and tests.
- Supabase project `fqallopztcjuimyuszug` for authentication, organisations, dossiers, actions, scenarios, invitations and notifications, with row-level security on every table.
- Standalone Lumina S, R and F remain separate repositories and deployments.

## Decision: how ONE consumes pillar results
ONE reads pillar results only from saved pillar versions. A version is a workspace dossier whose evidence holds a schema-validated packet (`src/pages/checkpoints.ts`). Derivation and approval live in `src/core/pillarOutputs.ts`.

Governance uses the existing dossier status column, so no migration is needed:

| Dossier status | Meaning in ONE |
|---|---|
| Draft | Saved version awaiting approval |
| Active | Approved version, at most one per pillar and scenario |
| Closed | Superseded approved version kept for history |

ONE uses the approved version when one exists, otherwise the newest saved version marked as awaiting approval. With no version it shows that nothing is assessed and links to the pillar. Each figure carries the version name, save date and approval date.

## Decision: one calculation definition
`src/core/calc/finance.ts` and `src/core/calc/strategy.ts` hold the DCF and opportunity scoring used by Lumina F, Lumina S and ONE. Changing a formula changes all three.

## Next architectural steps
1. Typed cross-pillar decision contract (organisation, decision case, alternative, assumption, approval, outcome), building on `src/core/intelligence/artifacts.ts`.
2. Route-level code splitting so the landing page and command centre load without the framework catalogue and legacy modules.
3. Bring standalone repositories in as versioned packages once their code is inspected; no destructive merge.
