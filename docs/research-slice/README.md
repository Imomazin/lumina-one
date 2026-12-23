# Lumina One research slice

Status: rehearsal build. Synthetic cases only. Not approved for use with participants.

This slice covers backlog items BL-02 to BL-10 from the M0 assessment. It is built on the approved visual baseline (commit 531eaf1, UI_REV=007). The landing page is unchanged and a pixel check proves it (see below).

## What it adds

| Area | Where | What it does |
| --- | --- | --- |
| Contracts | `packages/contracts` | Typed schemas for cases, options, risks, evidence, revisions, experiments and run records. Money in integer minor units. Canonical JSON and SHA-256 hashing. |
| Engines | `packages/engines` | NPV, IRR (reports unique, multiple or no root), payback, Gordon terminal value, expected and residual loss, seeded loss simulation, the six Lumina R constructs, weighted scoring and exhaustive portfolio search. |
| Orchestrator | `packages/orchestrator` | Joins strategy, risk and finance for one case. Applies risk losses once. Checks the capital budget and risk appetite. Creates immutable revisions and applies shocks. |
| Cases | `packages/cases` | Two fictional cases: a market entry choice and a capital-constrained portfolio. A draft rubric. Both marked not reviewed. |
| Research | `packages/research` | Seeded assignment, pseudonymous keys, run records, CSV export with a data dictionary, a manifest and replay. |
| Interface | `src/research` | Researcher console at `/research` and participant task pages at `/research/task/...`. Loaded on demand so the landing bundle is unchanged. |

Conditions A (conventional materials) and D (integrated intelligence) are implemented. B, C and E are defined and refused by assignment until they are built. AI is disabled in every condition.

## How to run it

```bash
npm ci
```

```bash
npm run dev
```

Then open `/research`. Create an experiment, open a task link, answer it and return to the console to export or replay.

Command line rehearsal and replay:

```bash
npm run rehearsal -- rehearsal-output 12 20270122
```

```bash
npm run replay -- rehearsal-output/bundle.json
```

Replay exits 0 only when every assignment, revision hash, feasibility result and displayed analysis is reproduced.

## Verification on this branch

All of these were run in this session on the integration branch.

| Check | Result |
| --- | --- |
| `npx tsc -b` (app, packages, tests and scripts) | exit 0 |
| `npm run lint` | exit 0. No errors. 120 warnings, all in inherited modules. New code has none. |
| `npm test` | 59 of 59 tests passed in 5 files |
| `npm run build` | exit 0. Main landing chunk 575.33 kB against 574.94 kB at 531eaf1. Research code is a separate 143 kB chunk. |
| Rehearsal then replay (24 synthetic records) | all values reproduced, exit 0 |
| Browser run of the console and 8 tasks | every task completed, condition D panel shown only on D tasks, replay in the browser reproduced 15 of 15 checks, CSV holds no free text, no console errors, no horizontal scroll at 390 px |
| Visual check against a fresh build of 531eaf1 | 12 of 12 captures pixel identical, run three times. A one-character change was caught. |

## Visual check

`scripts/visual-check.mjs` compares this build with a build of 531eaf1 at desktop, tablet and phone widths. It freezes the page clock and pauses every CSS animation at the same moment, so the cube is captured in the same pose in both. Only the build stamp text (commit and build time) is masked because it differs between any two builds. A capture that differs is retried up to twice because a rare timing flake was seen once. A real change differs on every attempt. The script header explains how to serve both builds.

## Limitations

- Cases, rubric, weights, probabilities and cash flows are illustrative. They are not evidence and have not been reviewed by a subject expert.
- The loss simulation treats risks as independent. Correlated risks will understate the tail.
- Readiness (IRS) and the other Lumina R constructs are provisional, uncalibrated indices. Their status as the owner's own constructs is decision 5 in the M0 report.
- Weighted scores are relative to the alternatives shown. They are not a judgement of the correct decision.
- Records are stored in the browser only. This is rehearsal storage and is not suitable for participant data. A governed store is decision 2.
- The legacy app stores in `/app` (issues A01 to A05) are not changed by this slice.
- CI now runs on `integration/**` and `claude/**` branches as well. It has not yet run on GitHub because the integration branch has not been pushed.

See `provenance.md` for where each part came from and `model-registry.csv` for model versions.
