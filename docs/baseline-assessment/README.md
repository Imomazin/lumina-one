# Lumina One baseline assessment (M0)

Assessment date 15 December 2026. Scope: everything section 5 of the master brief asks for M0. No application code has been changed.

## Files

| File | Content |
|---|---|
| `source-inventory.csv` | Every remote branch in the four repositories with full SHA, tree, date, author, ancestry, merge base, PR and relationship to the baseline |
| `feature-traceability.csv` | 96 features with source file and line, status, target module, disposition, priority and open issues |
| `issue-register.csv` | A01 to A18 verified plus A19 to A33 new, each with location and evidence |
| `model-compendium.csv` | 22 computations with formula as implemented, coefficients, input handling and evidence level |
| `build-evidence.md` | Commands, exit codes and runtime checks; raw logs in `evidence/build-logs/` |
| `architecture-decision.md` | Integration base, target architecture, alternatives, compatibility tests and rollback |
| `grant-readiness.csv` | Section 20 matrix with owner, deadline and verification |
| `backlog.csv` | Prioritised items with dependencies, acceptance and provisional estimates |
| `visual-baseline/` | Screenshots of 531eaf1 at three viewports, full-page captures, a reduced-motion capture and twelve cube frames at 250 ms |
| `evidence/` | Race test, numerical fixtures, capture script and their outputs |

## Source versions

All references in the brief still point at the same commits. Nothing new has landed on the S, R or F branches named in the brief since the earlier audit.

| System | Ref | Commit | Position |
|---|---|---|---|
| One visual baseline | claude/transparent-cubes-engaging-page-ui-rev-007-nm3OF | 531eaf1bb1511910307f32317eeb6c42254e75f8 | 6 ahead and 13 behind main; PR #13 open |
| One functional | claude/route-swap-to-composed-ui-nm3OF | ba601b9446cf87ce0e4bf02ce14bc1a4c9c94840 | 37 ahead of main; diverged from the baseline at 0b70603 so it does not contain rev 005-007 |
| One newer preview | claude/nifty-dijkstra-gqr0gu | 627f55b6bc613274763deed33c21bd366a03a8aa | 1 ahead of main; diverged from the baseline at 0b70603 |
| One main | main | 029548a7f2597224e1cd3cd8fc0ecd1f7f12bba7 | Does not contain the baseline; README says main deploys production |
| Lumina S | main | 67446b5f1d51104ae1e1d7d083e84fece743aa48 | Default branch |
| Lumina R | claude/setup-lumina-r-rebuild-ImuQP | 127ab38 | 54 ahead of main 0e8e46e |
| Lumina F | claude/nav-shell-2EP8J | 30a74eb | 34 ahead of main 317913a |
| Lumina F | claude/strategic-evolution-2EP8J | 968a100 | 9 ahead of main 317913a; shares no commits with nav-shell beyond main |

Open PRs in lumina-one are #9 to #17. None were merged or changed.

## What the code actually does

**Integration today is shallow.** In the baseline, Risk is derived from Strategy by keyword matching on free text and Finance is a projection from three constants (A02, A03). The two are chained through timer-delayed subscriptions, and a runtime test showed the stores exposing strategy B with risk and finance from strategy A for about 100 ms after each change (A04). Landing cubes link out to three separate Vercel previews (A21).

**The advanced capability sits in code that no screen uses.** Lumina R's Engine v2 layers (quantification, forecast, correlation, scenario, optimisation, confidence, governance, board pack) have no importer outside `src/engine` (A22). In Finance strategic-evolution, the LBO, comps, portfolio, sensitivity, seeded Monte Carlo, validation and worker modules have no importer, and the three-statement, LBO and comps modules do not compile (A23, build evidence). nav-shell compiles and is wired into its UI but has its own DCF, NPV and IRR with different rate units (A15).

**Several numbers are not what they claim to be.** R's PSU is a fixed-weight composite called a probability from "weighted regression" with a heuristic interval (A24). R's Monte Carlo is unseeded (A25). F's IRR fails without warning on cash flows with no IRR or with two IRRs, and the DCF terminal value has no WACC greater than g guard (A26, A27). S predictive analytics and real-time feeds are random numbers (A28).

**Security is demo grade everywhere.** `ProtectedRoute` lets every visitor into every /app route (A19). Both One and its embedded Risk module keep sessions in localStorage (A05). S verifies magic links by token length (A07). R stores an OpenAI key in localStorage and calls the API from the browser (A06).

**There is almost no test coverage.** S, R and both F branches have no tests and no CI. The baseline has neither. route-swap has CI and seven tests for the Button component (A10).

## Visual preservation record

The baseline was reproduced from 531eaf1 with `npm ci` and `vite build` and served with `vite preview`. It renders without errors and without horizontal overflow at 1440, 834 and 390 pixels wide. The deployed preview could not be compared because this session's network blocks the host, so these captures stand in for the deployment until you confirm they match it or allow access.

Three items on the approved landing need your decision. None is a layout change.

1. The section headed "Real results. Real companies." names TechCorp, FinanceFirst Bank and RetailMax with quoted individuals and outcome figures (A20). Unless these are real and approved, they should not appear in grant materials or any research instrument, and the brief forbids inventing customer relationships.
2. The hero claims auto-derived real-time intelligence, a 14-day free trial and no credit card (A33).
3. The cube and diamond animations ignore reduced-motion settings (A29). A fix would leave the default experience unchanged and show a still frame only to users who ask for reduced motion.

## Target architecture

Detailed in `architecture-decision.md`. In short: keep the baseline Vite shell, branch `integration/lumina-one-1.0-research` from 531eaf1, carry route-swap's CI and error-handling commits across individually, and move all S, R and F computation into framework-free TypeScript packages with schemas and golden vectors. UI from the other products is rebuilt in the baseline component kit. A server layer for identity, tenancy and AI comes in M1 and needs your approval because it creates resources.

The integration branch exists locally at 531eaf1 with no changes. It has not been pushed because this session may push only to its own working branch.

## Fastest credible route to a research demonstration before 22 January 2027

The grant needs a verified, honest slice rather than the platform. The slice is backlog items BL-02 to BL-10:

1. Infrastructure and visual regression guard on the integration branch.
2. One scenario revision contract and a single revision-keyed store, proven by the race test reaching zero mixed snapshots.
3. Canonical engines with golden vectors for expected loss, NPV, bracketed IRR, guarded DCF, capital-constrained selection and seeded simulation, plus R's strategy-risk constructs labelled provisional and uncalibrated.
4. Two synthetic cases (international expansion and capital-constrained turnaround) as versioned, hashed fixtures.
5. A research workspace offering condition A (conventional materials) and condition D (integrated S-R-F outputs), with seeded assignment, response capture, run records, export with dictionary and manifest, and a replay command.

It runs entirely on synthetic data with no backend, so it needs no paid resources and collects no participant data. The provisional estimate is about 27 engineering days. An early-January demonstration of the contract, engines and first case is realistic if you approve this week; the full slice is a mid-January target. Neither date is a commitment.

The full roadmap (S journey, R engine and pages, F reconciliation, orchestration, identity and tenancy) continues after the slice without changing the frozen research baseline.

## Decisions needed from you

1. Approve 531eaf1 as the integration base, with route-swap infrastructure cherry-picked commit by commit.
2. Approve the architecture in `architecture-decision.md`, including whether a hosted database and serverless functions may be created later in M1.
3. Decide the treatment of the customer stories and hero claims (A20, A33) and whether a reduced-motion variant is allowed (A29).
4. Confirm the R constructs (SCI, IRS, SEFS, CSRS, SDI, PSU, REPI) are your original provisional constructs, so the compendium can describe them that way.
5. Allow pushing `integration/lumina-one-1.0-research` to GitHub, or keep it on this session's working branch.
6. Confirm the deployed rev 007 preview matches the screenshots in `visual-baseline/`, or allow this session to reach it.
