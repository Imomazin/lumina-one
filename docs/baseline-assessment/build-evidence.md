# Build and test evidence

Environment: Claude Code cloud container, Linux, Node v22.23.5, npm 10.9.9, run on 15 December 2026. Each build used `npm ci` from the committed lockfile in a clean git worktree. Raw logs with ANSI codes stripped are in `evidence/build-logs/`.

| Build | Commit | npm ci | type check | production build | lint | tests |
|---|---|---|---|---|---|---|
| Visual baseline (rev 007) | 531eaf1 | 0 | `tsc -b` 0 | 0 | exit 2: no eslint config | no test script |
| route-swap | ba601b9 | 0 | inside build | 0 | exit 1: 13 errors, 114 warnings | vitest 7 of 7 passed (Button only) |
| nifty-dijkstra | 627f55b | 0 | inside build | 0 | exit 2: no eslint config | no test script |
| Lumina S main | 67446b5 | 0 | `tsc --noEmit` 0 | 0 | no lint script | no tests |
| Lumina R rebuild | 127ab38 | 0 | `tsc -b` inside build 0 | 0 | not run | no tests |
| Lumina F nav-shell | 30a74eb | 0 | `tsc --noEmit` 0 | 0 | not run | no tests |
| Lumina F strategic-evolution | 968a100 | 0 | `tsc --noEmit` exit 2: 16 errors | exit 1: fails to compile | not run | no tests |

strategic-evolution type errors are in `lib/finance/comps.ts` (375-390), `lib/finance/lbo.ts:369`, `lib/finance/statements.ts:259` and `lib/intelligence/insights.ts:277`, so the three-statement model, LBO and comps modules have never compiled at that commit.

npm reported known vulnerabilities at install time on every build (baseline: 1 critical, 14 high; strategic-evolution: 5 critical, 25 high). These counts come from the install summary and have not been triaged.

## Runtime evidence

| Check | Method | Result |
|---|---|---|
| Baseline renders | `vite preview` of the production build, Playwright Chromium at 1440x900, 834x1112 and 390x844 | Renders with no page or console errors; no horizontal overflow at any width |
| Deep links | Direct load of /login and six /app routes on `vite preview` | All render; Vercel rewrite behaviour not verified |
| Route protection | Direct load of /app routes with no session | All render (A19) |
| Reduced motion | Playwright `reducedMotion: 'reduce'` | Capture taken; source has no prefers-reduced-motion handling and no framer-motion MotionConfig, so motion is not reduced (A29) |
| Stale revision race | `evidence/race-entry.ts` bundled with esbuild against baseline stores | Three snapshots showed strategy B with risk and finance from A (`evidence/race-output.txt`) |
| Numerical fixtures | `evidence/fixtures.mjs`: independent formulas plus the IRR routine copied verbatim from Lumina F | NPV 4132.23 matches; IRR 13.0662% matches on a well-posed case; IRR returns -Infinity when no IRR exists and silently returns 10% when 10% and 20% are both roots; terminal value is Infinity at WACC = g and negative below it (`evidence/fixtures-output.txt`) |

## Not verified from this session

- The deployed Vercel preview for rev 007 could not be reached because this session's network policy blocks the host. The screenshots are from a local production build of the exact commit, so equivalence with deployment dpl_8AsMrfXaYMc8c5BDqCjSLxZsFY93 is not established.
- Vercel project settings, environment variables and production deployment source.
- Pull requests and CI history in the S, R and F repositories, because those repositories are read through anonymous git only.
