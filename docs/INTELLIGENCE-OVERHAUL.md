# Lumina ONE overhaul
## Product architecture
Preserve existing module routes and risk functionality. Extend registry with Foresight, Strategy, Competition, Risk, Finance, Scenario, Decision, Resources, Execution, Innovation, People, Sustainability, Governance, Learning and Strategic Superintelligence. Each must accept independent inputs, persist projects, produce typed outputs, and import outputs from other engines.
## Shared contracts
Every artifact has workspace ID, engine ID, schema version, artifact ID, input references, source provenance, assumptions, units, timestamps, uncertainty and revision. Transfers require explicit mapping and user approval; stale upstream revisions flag downstream results. Never silently overwrite decisions.
## Delivery gates
1. Inventory existing routes and functionality; baseline build and regression tests.
2. Premium responsive shell, original or licensed photography, accessible charts, reduced motion, light/dark themes.
3. Workspace authentication, tenant isolation, database migrations, audit log and evidence registry. No secrets in browser or repository.
4. Functional strategy, finance, scenario and decision engines; preserve risk. Add remaining engines incrementally. Each requires deterministic tests, independent workflows and cross-engine round-trip tests.
5. Connect public sources (World Bank, FRED, ONS, Companies House, GDELT, OpenAlex, Crossref) through server-side adapters with provenance, caching, rate limits and failure states. Label synthetic data. Never present unconnected services as live.
6. AI reasoning with source references, uncertainty, cost limits and human approval. Model withdrawal tests and deterministic fallback.
7. Digital twin, dependency graph, scenario simulation with reproducible seeds, decision ledger and executive reports.
8. Research mode: consent, de-identification, reproducible experiment manifests and exports. No participant collection before appropriate approvals.
9. Preview deployment, typecheck, lint, browser tests, accessibility, security and tenant isolation tests. Promote only after verification.
## Acceptance
Every enabled engine completes an end-to-end task with real user inputs, produces a saved artifact, exports it and passes it to another engine without re-entry. External connections must demonstrate successful authenticated or public retrieval and honest error states. No placeholder controls or fabricated metrics. Production remains unchanged until preview validation.
