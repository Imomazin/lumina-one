# Master execution register

Baseline: production branch `integration/lumina-one-vista-grade` at `160877e`, merged with `main` at `47096d6` (typed intelligence artifacts). Work branch: `claude/nifty-dijkstra-gqr0gu`.

Status values: Designed, Implemented, Tested, Deployed, Verified in production, Awaiting external authorisation, Awaiting paid infrastructure approval, Blocked.

| ID | Product | Area | Current behaviour (at baseline) | Required behaviour | Severity | Dependency | Status | Evidence | Deployment |
|---|---|---|---|---|---|---|---|---|---|
| W1-001 | ONE | Dependencies | 23 audit findings (3 critical, 14 high, 5 moderate, 1 low) | Remediate production exposure without forced upgrades | High | None | Tested | `1828712`; QUALITY_EVIDENCE.md §Dependencies | Not deployed |
| W1-002 | ONE | Command centre | Risk derived from assumption keywords, finance from fixed illustrative inputs | Read approved pillar versions with provenance; never invent figures | Critical | W1-003 | Tested | `150ba55`; `src/core/pillarOutputs.test.ts`; browser journey in QUALITY_EVIDENCE.md | Not deployed |
| W1-003 | S, R, F | Versions | Named versions saved, no approval state | Approve one version per pillar and scenario; supersede the prior approval; history kept | High | None | Tested | `150ba55` | Not deployed |
| W1-004 | ONE | Reporting studio | Report labelled as illustrative ONE local models | Report built from selected pillar versions with approval state per section | Critical | W1-002 | Tested | `150ba55` | Not deployed |
| W1-005 | S, F, ONE | Calculations | DCF and opportunity scoring defined inline in each page | One shared definition for each | High | None | Tested | `src/core/calc/*` | Not deployed |
| W1-006 | R (legacy module) | AI advisor | Scripted answers presented as AI with invented confidence percentages | Remove scripted AI; label fixed sample text | High | None | Implemented | `0c4d8fd` | Not deployed |
| W1-007 | R (legacy module) | Sign-in | Unrouted pages simulating Google and GitHub OAuth with random sample accounts | Remove | Medium | None | Implemented | `0c4d8fd` | Not deployed |
| W1-008 | ONE | Bundle | Main chunk 773 KB raw at audit; 824 KB after zod 4 | Initial route below 300 KB raw through route splitting | Medium | None | Designed | QUALITY_EVIDENCE.md §Bundle | Not deployed |
| W1-009 | ONE | Images | Unsplash hotlinked in `editorialPhotos.ts`, `Prism.tsx`, scenario and legacy risk pages | Local licensed assets with an asset register | Medium | Owner to supply or approve licensed images | Designed | `grep unsplash src` | Not deployed |
| W1-010 | ONE | Database | 3 unindexed foreign keys, 13 auth/RLS initialisation findings, 9 unused indexes reported by advisor | Evidence-based review before any change | Medium | Supabase access from this environment | Blocked | OUTSTANDING_DECISIONS.md D-03 | Not applicable |
| W1-011 | S, R, F standalone | Repositories | Not inspected in this session | Inspect, inventory simulated behaviour, add CI quality gates | High | Repository access for this session | Blocked | OUTSTANDING_DECISIONS.md D-02 | Not applicable |
| W1-012 | ONE | Legacy Risk module `/app/risk/*` | Sample records, local identity and fixed analytics under a demonstration banner | Retire in favour of `/app/risk-studio` or migrate useful views | Medium | W3 risk register | Designed | ROUTE_INVENTORY.md | Not deployed |
| W1-013 | ONE | Production deployment | Work not yet on the production branch | Merge to `integration/lumina-one-vista-grade` and verify on lumina.ambidexters.com | High | Owner approval to push to production branch | Awaiting external authorisation | OUTSTANDING_DECISIONS.md D-01 | Not deployed |
