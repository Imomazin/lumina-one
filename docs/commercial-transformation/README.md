# Commercial transformation

Working record for the commercial transformation mandate of 1 January 2027.

Branch: `transformation/lumina-one-commercial`, started from `e754249` (`integration/lumina-one-vista-grade`).

## Production baseline

The brief names `e754249` as the live deployment. This session could not confirm that.

| Evidence | Finding |
| --- | --- |
| GitHub deployments, Production environment | Newest is `47096d6` on `main`, 15 December 2026 |
| GitHub deployments for `e754249` | One Preview deployment only |
| Release audit of 23 December 2026 in `docs/transformation` | Names `482a7dc` as the production baseline |
| https://lumina.ambidexters.com | Redirects every visitor to Vercel sign-in (checked 1 January 2027). The production domain is behind Vercel Authentication, so it is not public and its build cannot be read from outside |

Vercel can promote a preview to production without a GitHub Production record, so `e754249` may still be live. Work proceeds on `e754249` as the brief instructs. Owner to confirm which commit is live.

## Baseline checks at e754249

Run in this session before any change: `npm ci`, type-check, lint (0 errors, 0 warnings), 302 of 302 tests in 39 files, and a production build with 89 JavaScript chunks. All passed.

## Surface inventory

`scripts/audit/crawl.cjs` (run it against a build made with `VITE_LUMINA_ALLOW_GUESTS=true`, since `/app` requires sign-in) starts from the declared routes, follows every same-origin link, and records controls, charts, tables, images, console errors, missing labels and overflow at 1440, 834 and 390 pixels wide. The result for the current branch is in `surface-inventory.csv`.

Current totals across 50 routes: 870 buttons, 486 inputs, 34 charts and 12 tables. About half the routes were found only by following links, mainly the subpages of the three studios and the framework libraries.

| Finding | State |
| --- | --- |
| `/strategy` rendered a blank page, reached from the Control plane empty state | Fixed: the link goes to Lumina S |
| Four scenario form fields on `/app/strategy` had labels not tied to the field | Fixed |
| No horizontal overflow on any route at tablet or phone width | Confirmed |
| Five images on three routes were hotlinked from images.unsplash.com and failed when that host was unreachable; they accounted for every console error found | Fixed. The Unsplash backdrops behind the engine prisms and the scenario banner are removed, leaving the original SVG prism and a gradient. A crawl of 50 routes on 1 January 2027 found no console errors |
| Images on the public landing, overview, corporate intelligence and global risk pages loaded from assets.science.nasa.gov and upload.wikimedia.org | Fixed on 2 January 2027. The landing page uses original SVG artwork, the overview hero and corporate intelligence banner use gradients, and the seismic map uses a CSS latitude and longitude grid (30 degree lines) in place of the Black Marble photograph. No page loads an outside image. `src/landing/editorialPhotos.ts` still builds Unsplash URLs but nothing imports it |
| `/app/integrations` redirects to the command centre | Open. Integrations live inside each studio; a register page is planned |
| The crawler's button check flagged collapsed panels as unnamed buttons | Crawler false positive, not a defect |

## Stage 1: Lumina Assistant

Built and tested. See `assistant.md`. It replaces the browser-only advisor that was the sole AI feature. The hosted model is `openai/gpt-5-mini` through Vercel AI Gateway with the project's OIDC token and free allowance controls. An Anthropic key is no longer needed. The owner confirmed real answers on the preview for all three engines and ONE.

## Framework recount

Counted from `src/frameworks/catalogue.ts` on 2 January 2027: 240 frameworks, matching the 80, 71 and 89 shown in navigation. A test keeps the two in step. Every framework is listed in `framework-register.csv` with its class, studio route and source.

| Class | Meaning | Strategy | Risk | Finance |
| --- | --- | --- | --- | --- |
| Built into studio | Has a working tab in the pillar studio that uses it on workspace data | 13 | 4 | 21 |
| Calculator | Computes a result from numeric inputs in the framework library | 5 | 9 | 54 |
| Guided worksheet | Structured questions whose answers are saved and exported; no calculation | 62 | 58 | 14 |
| Total | | 80 | 71 | 89 |

111 entries cite a general body of work (for example "SWOT planning tradition" or standard corporate finance) and no named publication. These are marked `General attribution` in the register. They are not misattributions, but a named primary source would be stronger where one exists. Adding one is a content task for the owner or a reviewer because sources must not be supplied from memory.

## Intervention lifecycle

Built on the existing corrective actions in each pillar studio (`src/core/lifecycle.ts`, `src/core/corrections.ts`, `src/pages/Corrections.tsx`). No database change was needed.

| Stage | How it works |
| --- | --- |
| Identify | A finding from the approved version's engine output (capability gap, risk above appetite, budget variance, negative NPV), or a measure the person enters |
| Diagnose | Likely cause and the evidence for it, with a reference |
| Evaluate | At least two options, one of them doing nothing, each with expected effect, effort and main risk in the person's own words |
| Recommend | One option chosen with a rationale. Choosing to do nothing saves nothing |
| Approve | Shows the proposed action, the records affected, the expected implications and the authorisation required. Nothing is written until the approver names themselves and their role and confirms their authority |
| Execute | The corrective action and its linked workflow task are created. The case is fixed: the existing database guard rejects any later change to it |
| Monitor | Measured results are appended with dated evidence |
| Verify | In a team workspace a different editor must verify a met target before it closes |
| Reassess | A missed target, or a result returned by the verifier, requires a revised intervention and a future review date |

Each action shows a lifecycle strip with its current stage. Actions created before this change still load and say that no diagnosis or approval was recorded.

Verified by 7 new or changed tests, including the full flow in the page and the rule that the saved action must be the approved option. Not yet verified: a save to a real Supabase project, because there is no project access from this session. The approver is whoever signs in and confirms; the database does not yet stop the person who drafted an action from approving it. Separating the two needs a migration and owner sign-off.

## End-to-end synthetic demonstration

Public route `/demo`, outside sign-in. It tells one story on Fenmoor Foods (synthetic), as of 1 April 2027: the strategy ranking, the risk register and loss simulation, the investment appraisal, two interventions taken through the lifecycle, and the board report that results. Code is in `src/demo/story.ts` and `src/pages/Demo.tsx`.

- Every figure comes from the same engines the assistant and studios use, run on the synthetic fixtures. The findings that join the pillars are generated from those figures, for example that finance breaks the strategic tie because direct-to-consumer has a negative NPV.
- One intervention succeeds: R-101 falls from 16 to 12, misses, gets a revised action, reaches 8 and is verified by a synthetic internal audit. One fails: R-102 stays at 12 through two reviews and is in Reassess with a third action due 20 May 2027.
- The board report shows "Review required". It lists the open action, the findings still in the approved risk model and the fact that R-101's verified result is not yet reflected in that model. It prints on its own.
- Isolation: the page holds everything in memory and imports no authentication, Supabase or workspace storage. A test fails if it loads any of them, calls the network or touches browser storage. Every section is labelled synthetic.

Checked in Chromium at 1366 and 390 pixels wide on 2 January 2027: no horizontal overflow, no console errors, nothing written to browser storage. The only outside requests are Google Fonts, which `index.html` loads for the whole site; self-hosting the font belongs to the public site rebuild. The landing page does not link to `/demo` yet.

## Public site

Changes to `/` on 2 January 2027 (`src/landing/LandingPageNew.tsx`, `src/landing/LandingArt.tsx`):

- The three hotlinked NASA and Wikimedia photographs are replaced by original SVG artwork: a source-signal diagram for the data section and the nine-stage lifecycle loop. Both stop under reduced motion and with the page's pause control.
- Inter is self-hosted from `@fontsource-variable/inter` (SIL Open Font Licence), so the site makes no request to Google Fonts.
- The demonstration is linked from the navigation, the hero, each engine card, the lifecycle section and the footer. The engine card arrow used to open the app in a new tab.
- The data section said the four sources were connected intelligence. It now says connectors are built into the studios and run when asked, because no successful live connection has been shown from this session. The 20 markets figure matches `src/intelligence/data.ts`.
- New sections for the intervention lifecycle and the assistant, describing only what is built and tested.
- Added a meta description, an SVG favicon and `robots.txt`, which keeps `/app/` and research task pages out of search indexes.

No endorsements, customer names, statistics or prices appear on the page.

Public pages no longer load the app. `src/App.tsx` is now a small router for `/`, `/demo` and `/research`; everything that needs sign-in, organisations or workspace state moved to `src/AppShell.tsx`, which loads only for `/login` and `/app`. The first bundle fell from 516 KB to 214 KB (69 KB compressed): React, the router and the landing page. Supabase, zod and the workspace stores now arrive with the app shell. The lifecycle stage names moved to `src/core/stages.ts` so the landing page can draw the loop without loading the lifecycle schemas.

Lighthouse 12, mobile profile, production build served locally, 2 January 2027:

| Page | Performance | Accessibility | Best practices | SEO | Scripts transferred |
| --- | --- | --- | --- | --- | --- |
| `/` | 99 | 100 | 100 | 100 | 68 KB |
| `/demo` | 95 | 100 | 100 | 100 | 160 KB |
| `/login` | 95 | 100 | 100 | 100 | 162 KB |
| `/research` | 94 | 95 | 100 | 100 | 128 KB |

Desktop scores before the split were 100 for `/` and 99 for `/demo`. The demonstration computes its story in a Web Worker and paints the organisation card first. These are local results and must be repeated on the Vercel preview. Accessibility at 100 is an automated check, not a WCAG 2.2 AA audit; keyboard and screen reader testing is still to do. The research page scored 95 because grey text in the workbench had a contrast ratio of 3.66 against the 4.5 needed; the accessibility audit fixed it. See [accessibility.md](accessibility.md).

A crawl of all 51 routes after the split matched the crawl before it in destination, heading and content, apart from the intended changes to `/` and the new `/demo`.

The three images named after customers (`customer-financefirst-risk.jpg`, `customer-retailmax-forecast.jpg`, `customer-techcorp-dashboard.jpg`) were removed from `public/images` at the owner's request on 2 January 2027. They remain in git history. The unused `src/landing/LandingPage.tsx` now points at the neutral dashboard previews instead. Legal pages (privacy, terms) are not published; drafts need owner review first.

## Cross-tenant security tests

`npm run test:db` applies every migration to a disposable Postgres and runs the database tests, including a two-organisation test that checks every read, write, move, invitation, approval and file path across the boundary is refused. CI runs it on each push. See [security-tests.md](security-tests.md).

## Command centre

The ONE overview now opens with an executive brief of exceeded limits and items to watch, each with routes to investigate, start a corrective action or ask the assistant, followed by approvals, interventions against targets, a decision dependency map and evidence freshness. See [command-centre.md](command-centre.md).

## Sign-in and onboarding

Rebuilt sign-in page, first-run welcome flow, invitation join links and a fail-closed sign-in requirement switch. Details, verification and the decisions it needs are in [auth-onboarding.md](auth-onboarding.md).

## Needs the owner

These block further verification. None can be done from this session without your approval or access.

1. Confirm which commit is live on lumina.ambidexters.com, and whether the domain should stay behind Vercel sign-in. A public site and demonstration need it lifted for public pages at cutover.
2. Confirm the gateway prices used in the assistant's cost estimate (`assistant.md`). The owner confirmed on 2 January 2027 that the hosted model answers all five synthetic checks on the preview.
3. A decision on whether workspace records may be sent to the hosted model (`LUMINA_AI_WORKSPACE_DATA`), after legal review.
4. Access to a Supabase project, or a branch of it, with two test organisations for the cross-tenant tests. Production data must not be used.
5. Access to the legacy repositories for Lumina R, Lumina F and the strategy app, for the parity matrix.

## Earlier open decisions

Still open from the research slice: architecture and hosting, customer stories and hero claims, the reduced-motion cube, whether SCI, IRS, SEFS, CSRS, SDI, PSU and REPI are your own constructs, and whether to raise UI_REV to 008.

## Related branch

`redesign/lumina-obsidian` (31 December 2026) branches from `main` and does not contain `e754249`. It holds a black and gold redesign and device-local workflows. It is treated as a design source to reconcile, not merged.
