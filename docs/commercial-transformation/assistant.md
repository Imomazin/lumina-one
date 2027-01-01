# Lumina Assistant

Status on 1 January 2027: built and tested on branch `transformation/lumina-one-commercial`. Not yet run against the live model because no provider key is configured. Not deployed to production.

## What it does

The assistant answers questions about strategy, risk and finance for one workspace and one scenario. It reads the approved version of each engine's saved model, runs the existing Lumina calculation engines and explains the results.

- Every figure comes from a typed tool that wraps a deterministic engine in `src/core/calc`. The model does not calculate.
- Each answer lists the tools it used, the record and version each one read, the engine that produced the figures and any inputs taken from the conversation.
- Answers label each material statement as Record, Calculation, Assumption or Inference.
- Figures in an answer that match no tool result or question are flagged beside the answer as unverified.
- The assistant can draft an intervention with an owner, baseline, target and review date. It saves nothing. The person approves it and the interface creates the action with the person's own permissions.

Entry points: a launcher on every workspace page (Ctrl or Cmd with J), the full page at `/app/assistant`, the Lumina Assistant tab in Cloud workspace, the sidebar and command search. Suggested questions change with the current engine.

## Tools

| Tool | Engine | Reads |
| --- | --- | --- |
| get_workspace_overview | context loader | which versions exist and their approval state |
| get_strategy_analysis | calc/strategy | option ranking and the weights at which the leader changes |
| get_risk_analysis | calc/risk and calc/quantRisk | residual scores against appetite, weak controls, overdue reviews |
| run_loss_simulation | calc/quantRisk | seeded Monte Carlo loss results with optional stress factors |
| get_finance_analysis | calc/appraisal | NPV, IRR (multiple or none reported as such), MIRR, payback, capital rationing |
| appraise_cash_flows | calc/appraisal | cash flows given in the conversation, recorded as assumptions |
| appraisal_sensitivity | calc/appraisal | NPV by discount rate and inflow scale, and the break-even scale |
| propose_intervention | none | drafts a proposal and writes nothing |

Every tool input is validated with zod before it runs. Unknown tools and invalid input return an error to the model and never run.

## Models

- Hosted: Claude through the Anthropic Messages API, called only from the server function `api/assistant.js`. Default model `claude-opus-5-6` at medium effort with adaptive thinking. Server-side fallback to another model is on when a request is declined. This model requires the provider account to keep 30-day data retention; an account under zero data retention needs another model set in `LUMINA_AI_MODEL`.
- On this device: the browser's built-in model where one exists. The analysis tools run in the browser and the model only explains the results. Nothing is sent to the server.

## Data and security controls

| Risk | Control |
| --- | --- |
| Key exposure | The key is read from the server environment only. It never reaches the browser, a `VITE_` variable, browser storage or the repository. `GET /api/assistant` reports whether a key is set without returning it. |
| Cross-tenant leakage | Cloud records are read with the signed-in person's own token and the publishable key, so row-level security decides what is visible. No service role key is used. Membership of the named organisation is checked. |
| Unapproved provider | Workspace records go to the hosted model only when the operator sets `LUMINA_AI_WORKSPACE_DATA=enabled` and the person ticks consent for the session. Until then only the synthetic demonstration workspaces work with the hosted model. |
| Prompt injection | Record text reaches the model only inside tool results. The system prompt tells the model to treat tool results as data and never follow instructions in them. A test puts an instruction inside a record and checks where it lands. |
| Unauthorised writes | No tool writes. Proposals need the person's approval in the interface and are saved with their permissions. Demonstration proposals are never saved. |
| Invented figures | Untraced figures are flagged. Register scores are described as ordinal and are never summed or turned into money. |
| Cost | Per-question token budget (default 400,000), step limit of 8 rounds, prompt caching of the stable system prompt and tools, and a per-caller limit of 30 questions an hour. |
| Logs and storage | The function logs no question or answer text. Conversations stay in memory in the browser and are cleared on reload. |

The hourly limit is held in each function instance. It stops bursts from one caller but is not a durable quota. A durable quota needs a shared store.

## Configuration

Server environment variables in Vercel (never prefixed `VITE_`):

| Name | Required | Purpose |
| --- | --- | --- |
| ANTHROPIC_API_KEY | yes, for the hosted model | provider credential |
| LUMINA_AI_MODEL | no | model ID, default `claude-opus-5-6` |
| LUMINA_AI_EFFORT | no | low, medium, high, xhigh or max; default medium |
| LUMINA_AI_WORKSPACE_DATA | no | `enabled` allows workspace records to go to the hosted model |
| LUMINA_AI_TOKEN_BUDGET | no | tokens per question, default 400000 |
| LUMINA_AI_REQUESTS_PER_HOUR | no | per caller, default 30 |
| SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY | no | fall back to the existing `VITE_SUPABASE_*` values |

The function time limit is set to 60 seconds in `vercel.json`.

## Build

The server code lives in `src/assistant` and is bundled by `scripts/build-api.mjs` into `api/_lib/assistant.mjs`. `npm run build` regenerates it. CI and `npm run validate` fail if the committed bundle is stale.

## Verification

Run in this session on 1 January 2027:

- 38 assistant tests across `src/assistant/assistant.test.ts` and `src/assistant/client.test.ts`. The full suite passed 340 of 340.
- The same question on the two demonstration workspaces gives different answers: Calder funds the Munich subsidiary and the joint venture for total NPV 3.681 million; Fenmoor funds the range closure and packing automation for total NPV 1.427 million, with R-101 and R-102 above appetite.
- In Chromium through the real handler with a scripted provider standing in for the model: streaming, the evidence panel, the untraced-figure warning, the drawer on another page, Escape to close and no overflow at 390 pixels wide.
- A browser with no built-in model and no hosted key shows a clear message and disables sending.
- The on-device path with a stub browser model uses the engine figure, flags an invented one and makes no request to the server.
- The function file was loaded in Node with a dummy key. The request reached the provider and was refused for the credential, which the interface reports plainly.

Not yet verified:

- A real answer from the hosted model. This needs a provider key.
- Firefox and Safari. Only Chromium is installed here.
- Cloud workspace answers against a real Supabase project with two organisations. This needs project access.
- The Vercel deployment of the function.

## Still to decide

- Approval to configure a paid provider key and its monthly spend limit. Owner decision.
- Whether workspace records may go to the hosted provider, and on what terms. Owner decision with legal review.
