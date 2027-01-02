# Architecture decision record: integration base and target architecture

Status: proposed, awaiting approval.

## Context

The approved experience is a Vite, React 18 and Tailwind 4 single-page app at 531eaf1. Lumina S is Next 14 with React 18, Lumina R is Vite 7 with React 19 and Lumina F is Next 16 with React 19. The valuable assets in S, R and F are mostly pure TypeScript computation (R `src/services` and `src/engine`, F `lib/finance`, `lib/analysis` and `lib/intelligence`) plus page designs that depend on their own frameworks. Server code exists only in S (Next API routes) and F strategic-evolution (Prisma and NextAuth), and none of it is production ready (A07, A08, A23).

## Decision

1. Integration base: branch `integration/lumina-one-1.0-research` from 531eaf1. route-swap is not used as the base because it replaces the approved landing (UI_REV 008-010). Its infrastructure commits are carried across individually with provenance: CI workflows, eslint and prettier config, vitest setup, ErrorBoundary, logger, toaster and vercel.json.
2. Keep the Vite shell. Add npm workspaces under `packages/`:
   - `contracts`: zod schemas and types for Scenario, ScenarioRevision, Assumption, EvidenceItem, ComputationalRun, Experiment and related entities, with explicit units, period and currency.
   - `engine-risk`, `engine-finance`, `engine-strategy`: pure deterministic functions ported from R, F and S with golden vectors. No React, no DOM, no network.
   - `research`: condition assignment with a seeded generator, run records, export, dictionary, manifest and a Node replay command.
3. UI from S, R and F is rebuilt in the baseline component kit on top of the packages. React 19 or Next-specific components are not copied.
4. Server: Vercel serverless functions under `/api` for AI calls and server-side authorisation, with PostgreSQL and row-level security as the candidate store. This needs your approval because it creates resources; nothing in the research slice depends on it.
5. Scenario state: one store keyed by `scenario_revision_id`. Every computation is a run tied to a revision with states pending, running, completed, failed, cancelled and stale. The UI shows a run only when its revision matches the selected one.

## Alternatives considered

| Option | Benefit | Cost | Verdict |
|---|---|---|---|
| Vite shell plus portable packages (chosen) | Keeps approved visuals untouched; engines testable in Node; replay without a browser | UI from S, R and F must be rebuilt | Recommended |
| Move everything into Next 16 and re-host the landing | Server routes built in; F code closer | Landing moves framework, so visual regression risk is high and React 19 upgrade touches the cubes | Rejected for now |
| Keep separate apps linked or iframed | Fastest | Excluded by the brief; no shared revision | Rejected |
| Upgrade baseline to React 19 first | Aligns with R and F | Unneeded for pure-function ports; risk to framer-motion behaviour | Deferred |

## Compatibility tests before implementation

- Build the baseline with the route-swap infrastructure commits applied and compare screenshots with `visual-baseline/` at zero tolerance on the hero and cube frames with animation frozen.
- Compile each ported engine file under the baseline TypeScript settings (`~5.6`) and the packages' own config.
- Run the copied F and R functions against golden vectors before any UI uses them.

## Rollback

The reference branch, its PR #13 and all source branches stay untouched. The integration branch is reviewed per milestone and each milestone is tagged. Rolling back a milestone is a revert commit on the integration branch, so no history is rewritten. Preview deployments are per-branch, so the approved rev 007 preview is never replaced.
