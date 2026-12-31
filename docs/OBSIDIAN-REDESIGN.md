# Lumina One — Obsidian design revision

## Design direction

The platform uses an original black-and-gold visual identity inspired by precision decision instruments: warm black surfaces, muted brass, thin rules, editorial serif headlines, a bespoke optical photograph and compact informational typography. A light parchment theme uses the same hierarchy. The visual language is intentionally independent from VisTa.

## Scope

- Rebuilt public landing, sign-in, workspace shell, overview, control plane, strategy editor and finance workspace.
- Added a single persisted theme shared by the platform and Risk settings. The black theme is the initial default.
- Restyled the existing Risk dashboard and its eleven specialist routes with coherent navigation, panels, buttons, tokens, risk badges, responsive sizing and local case-study imagery.
- Real scenario-derived values populate the overview, flow, exposures, financial pressure and activity. The finance chart and underlying data table explicitly identify illustrative model assumptions.
- Strategy now supports a separate new-scenario workflow and immediate propagation. The control-plane scenario selector switches existing scenarios. Rehydration derives outputs from the active persisted scenario, and stale asynchronous outputs are rejected.
- The risk coach widget opens the existing demonstration coach with a prefilled question. It does not imply a connected generative AI service.
- Risk analytics now visualizes the existing sample register, with working severity filtering, correctly proportioned record and category charts, and CSV export. Legacy reports have responsive layouts; sample report actions are not connected to real report files.
- Shared palette and utility styles maintain contrast and semantic red / amber / green states.

## Verification

`npm ci` and `npm run build` compile the production bundle without TypeScript errors. Local Chromium smoke tests cover landing, demo scenario activation, create/update/switch/reload, derived Risk and Finance, existing Risk routes, coach prompt routing, theme persistence and mobile navigation. The design review also includes desktop and mobile screenshot inspection.

## Scope limitations

The repository's existing authentication/demo configuration, sample risk records, example integration statuses and rule-based analytics are not replaced with production backends. Supabase credentials and real external connectors are not configured by this design PR. Example portfolio and projections are visibly identified as illustrative. Deployment should be reviewed in a preview before merging to production.
