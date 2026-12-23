# Provenance

Every transferred part is listed with its source. Nothing was merged wholesale.

## Base

The integration branch starts at commit 531eaf1 on `claude/transparent-cubes-engaging-page-ui-rev-007-nm3OF`. This is the approved UI_REV=007 build.

## Ported from route-swap

Source branch `claude/route-swap-to-composed-ui-nm3OF`. Files were taken one commit at a time, not merged.

| File | Source commit | Change after porting |
| --- | --- | --- |
| `eslint.config.js` | 7207ef1 | Added the packages and tests projects |
| `vitest.config.ts` | 7207ef1 | Rewritten for the `@lumina` alias and package tests |
| `src/test/setup.ts` | 7207ef1 | none |
| `src/core/error/ErrorBoundary.tsx` and `index.ts` | 7207ef1 | none |
| `src/core/logging/logger.ts` and `index.ts` | 7207ef1 | none |
| `.github/workflows/ci.yml` | 7207ef1 | Triggers widened, missing format check removed, rehearsal and replay added |
| `.github/workflows/build.yml` | 7207ef1 | Triggers widened |
| `.github/workflows/dependency-review.yml` | 7207ef1 | none |
| `vercel.json` | 5514301 | none |

Runtime dependency upgrades in 7207ef1 were not taken, to protect the approved visuals.

## Ported from Lumina R

`packages/engines/src/constructs.ts` reproduces SCI, IRS, SEFS, CSRS, SDI and PSU from lumina-R commit 127ab38, file `src/services/strategyRiskEngine.ts`. The formulas are unchanged. Two changes were made: CSRS takes a reference date instead of reading the clock, and PSU is labelled an uncalibrated index.

## Written for this slice

Contracts, finance and risk engines, the orchestrator, both cases, the research package, the research interface, the run and replay scripts and the visual check. The finance and risk engines are new code checked against hand-worked values. They replace the defects found in M0 (IRR returning minus infinity or silently picking one root, and the Gordon value going infinite or negative).

## Changed baseline files

| File | Change | Visual effect |
| --- | --- | --- |
| `src/App.tsx` | Adds a lazy `/research/*` route | none, proven by the visual check |
| `src/modules/risk/pages/RiskFrameworks.tsx` | Braces around switch cases and three redundant assertions removed for lint | none |
| `vite.config.ts` | `@lumina` alias and a software commit stamp | none |
| `tsconfig` files, `package.json` and `.gitignore` | Alias, test and script configuration, exact pinned dev tools, `zod` | none |
