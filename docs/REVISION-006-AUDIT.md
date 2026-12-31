# Lumina One — revision 006 release review

Scope: isolated public GitHub review branch `redesign/lumina-obsidian`; not production approval.

## Design and accessibility
- New visitors see a neutral, paper-white workspace; dark mode is obsidian and gold. An explicit White/Black toggle is available from the landing and workspace; the choice persists. Existing saved choices are respected.
- Typography is reduced roughly two scale steps throughout the application, retaining a legibility floor for compact metadata. Reworked surface contrast, header, navigation, workspace search, report and risk visualisation layouts; responsive styles, skip link, reduced-motion support, and route fallbacks.
- Browser verification on the first revision 006 deployment: 23 direct page routes in each theme (46 desktop route renders), no page-level horizontal overflow or broken loaded images at the tested desktop viewport. This is a smoke audit, not a complete accessibility compliance assessment. Mobile-device runtime retest is outstanding; the local Chromium executable is unavailable.

## Working flows exercised in the hosted preview
| Area | Observed result |
|---|---|
| Theme switching | White/black variants display correctly, including workspace. |
| Global navigation | Search found and navigated to Reports. |
| Risk reporting | Generated an eight-record report, downloaded CSV, reloaded and reopened the saved report. |
| Team and administration | Created a synthetic directory record, changed assignment in Administration, verified change in Team. Local directory only, not authentication provisioning. |
| Scenario risk register | Created a synthetic 4×5 risk, classified it as critical; local record persisted. |
| Risk Coach | Correctly prioritised the synthetic 20/25 risk using register data; local rules, not a live external LLM. |
| Specialist agents | Four specialist agents executed and returned findings in the workspace. |
| Simulation | Ran 10,000 paths and deterministic comparison. |
| Connected public evidence | Retrieved ten GitHub public records and twelve World Bank UK GDP records. No data imported in this QA check. |

## Defects repaired
- Inert report, team and settings controls replaced by working, explicitly device-local workflows; CSV and text downloads; safe CSV cell escaping.
- Risk Coach no longer interpolates user-supplied text into HTML; answers are grounded in available scenario or illustrative records. History and export are local.
- Risk analytics median, correlation and missing values corrected; source selection lets active scenario records feed charts and export. Common probability × impact severity bands: low 1–5, medium 6–11, high 12–15, critical 16–25. FMEA RPN remains a separate scale.
- Monte Carlo input validation and degenerate-distribution handling, Bow-Tie JSON and FMEA CSV import/export, local alerts state, unknown-route fallback, safe malformed demonstration session handling and duplicate avoidance.
- Existing sample content is identified as illustrative; do not interpret sample alerts as notifications from a monitored company.

## Verification limits / release gates
- Real private-provider integrations are not activated merely by adding a connector UI. Eleven private-provider entries need credentials/configuration and provider-side verification; the two public-source reads above succeeded.
- Real sign-in/email delivery, role enforcement and user provisioning against a configured backend, cross-device persistence, tenant isolation, durable background jobs, external LLMs, end-to-end integration contracts, load testing and a formal security/accessibility review remain gates before commercial production release.
- Device-local records and illustrative datasets are not substitutes for a production multi-user database. Synthetic test rows were confined to the review browser.
- Final local production build passed; automated suite passed 36 of 36 tests, including two new severity-consistency checks. Source tests cover engineering logic, not every browser action or every possible input.
