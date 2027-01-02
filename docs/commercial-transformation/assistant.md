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

- Hosted: `openai/gpt-5-mini` through Vercel AI Gateway, called only from the server function `api/assistant.js` with the AI SDK (`ai` 7.1.23, `@ai-sdk/gateway` 4.0.183, both pinned). On Vercel the gateway authenticates with the project's OIDC token, so no provider key is stored anywhere. Outside Vercel it reads `AI_GATEWAY_API_KEY` from the server environment. Reasoning is set to low.
- Other providers: the model is a gateway model ID, so another model is a change to `LUMINA_AI_MODEL`. Anthropic can also be called directly with `LUMINA_AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY`. Nothing requires an Anthropic key any more.
- On this device: the browser's built-in model where one exists. The analysis tools run in the browser and the model only explains the results. Nothing is sent to the server.

## Data and security controls

| Risk | Control |
| --- | --- |
| Key exposure | On Vercel there is no key: the gateway uses the deployment's OIDC token, which exists only inside the function. Any key used elsewhere is read from the server environment only and never reaches the browser, a `VITE_` variable, browser storage or the repository. `GET /api/assistant` reports the provider, model and whether a credential is present, never the credential or the balance. |
| Cross-tenant leakage | Cloud records are read with the signed-in person's own token and the publishable key, so row-level security decides what is visible. No service role key is used. Membership of the named organisation is checked. |
| Unapproved provider | Workspace records go to the hosted model only when the operator sets `LUMINA_AI_WORKSPACE_DATA=enabled` and the person ticks consent for the session. Until then only the synthetic demonstration workspaces work with the hosted model. |
| Prompt injection | Record text reaches the model only inside tool results. The system prompt tells the model to treat tool results as data and never follow instructions in them. A test puts an instruction inside a record and checks where it lands. |
| Unauthorised writes | No tool writes. Proposals need the person's approval in the interface and are saved with their permissions. Demonstration proposals are never saved. |
| Invented figures | Untraced figures are flagged. Register scores are described as ordinal and are never summed or turned into money. |
| Cost | See Free allowance controls below. |
| Logs and storage | The function logs no question or answer text. Conversations stay in memory in the browser and are cleared on reload. |

## Free allowance controls

The aim is to stay inside the gateway's free credit. No payment method, credit purchase, automatic top-up or subscription was set up in this work, and none is needed. Without a payment method the gateway stops serving when the credit runs out, so the worst case is the assistant pausing, not a bill.

| Control | Default | Setting |
| --- | --- | --- |
| Balance floor: the gateway balance is read at most once a minute and new questions are refused below it | 0.50 USD | `LUMINA_AI_MIN_BALANCE_USD` |
| Daily spend cap per function instance, estimated from token counts, reset at midnight UTC | 0.25 USD | `LUMINA_AI_DAILY_BUDGET_USD` |
| Token budget per question, across all tool rounds | 60,000 | `LUMINA_AI_TOKEN_BUDGET` |
| Output limit per model call | 4,000 tokens | fixed |
| Tool rounds per question | 6 | fixed |
| Questions an hour, signed-in caller | 30 | `LUMINA_AI_REQUESTS_PER_HOUR` |
| Questions an hour, anonymous caller by IP | 10 | `LUMINA_AI_ANONYMOUS_REQUESTS_PER_HOUR` |
| Repeated opening questions on a demonstration workspace are answered from a one-day cache and labelled as saved | on | fixed |
| Switch off the hosted model | off | `LUMINA_AI_DISABLED=true` |

The interface shows when the allowance is low or paused and offers the on-device model where the browser has one.

The cost estimate uses prices of 0.25 USD per million input tokens, 2 USD per million output tokens and 0.025 USD per million cached input tokens. These are provisional: the owner must confirm them against the gateway's published price for `openai/gpt-5-mini` and set `LUMINA_AI_PRICE_INPUT_PER_M`, `LUMINA_AI_PRICE_OUTPUT_PER_M` and `LUMINA_AI_PRICE_CACHED_INPUT_PER_M` if they differ. The size of the free credit and how often it renews were not checked from this session; the balance floor reads the live balance, so it does not depend on either.

The hourly limits, daily cap and cache are held in each function instance. They stop bursts but are not a durable quota across instances; the balance floor is the control that holds across all of them. A durable quota needs a shared store.

## Configuration

Server environment variables in Vercel (never prefixed `VITE_`):

| Name | Required | Purpose |
| --- | --- | --- |
| (none on Vercel) | | AI Gateway uses the project OIDC token. OIDC must be enabled for the Vercel project, which is the default for new projects |
| AI_GATEWAY_API_KEY | only outside Vercel | gateway credential for local or other hosting |
| LUMINA_AI_PROVIDER | no | `gateway` (default) or `anthropic` |
| LUMINA_AI_MODEL | no | default `openai/gpt-5-mini` for the gateway, `claude-opus-5-6` for Anthropic |
| LUMINA_AI_REASONING | no | minimal, low, medium or high for the gateway; default low |
| ANTHROPIC_API_KEY and LUMINA_AI_EFFORT | only with `LUMINA_AI_PROVIDER=anthropic` | direct Anthropic credential and effort |
| LUMINA_AI_WORKSPACE_DATA | no | `enabled` allows workspace records to go to the hosted model |
| LUMINA_AI_DISABLED, LUMINA_AI_MIN_BALANCE_USD, LUMINA_AI_DAILY_BUDGET_USD, LUMINA_AI_TOKEN_BUDGET, LUMINA_AI_REQUESTS_PER_HOUR, LUMINA_AI_ANONYMOUS_REQUESTS_PER_HOUR, LUMINA_AI_PRICE_* | no | free allowance controls above |
| SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY | no | fall back to the existing `VITE_SUPABASE_*` values |

The function time limit is set to 60 seconds in `vercel.json`.

## Build

The server code lives in `src/assistant` and is bundled by `scripts/build-api.mjs` into `api/_lib/assistant.mjs`. `npm run build` regenerates it. CI and `npm run validate` fail if the committed bundle is stale.

## Verification

Run in this session on 1 January 2027:

- 53 assistant tests across `src/assistant/assistant.test.ts` and `src/assistant/client.test.ts`. The full suite passed 355 of 355. The gateway tests run the full tool loop through the AI SDK with its mock model, so message conversion, tool calls, engine results, usage and the untraced check are all exercised. The allowance tests cover the balance floor, the daily cap and its reset, the cache, the anonymous limit and the switch.
- The same question on the two demonstration workspaces gives different answers: Calder funds the Munich subsidiary and the joint venture for total NPV 3.681 million; Fenmoor funds the range closure and packing automation for total NPV 1.427 million, with R-101 and R-102 above appetite.
- In Chromium through the real handler with a scripted provider standing in for the model: streaming, the evidence panel, the untraced-figure warning, the drawer on another page, Escape to close and no overflow at 390 pixels wide.
- A browser with no built-in model and no hosted key shows a clear message and disables sending.
- The on-device path with a stub browser model uses the engine figure, flags an invented one and makes no request to the server.
- The bundled function reports the gateway as configured on Vercel (`VERCEL=1`) with no Anthropic key.

Reported by the owner on 2 January 2027: on the preview of commit 310c021, signed in to Vercel, the hosted model answered all five synthetic checks (Strategy, Risk, Finance, the cross-engine ONE question and the Finance question on the second workspace) through AI Gateway with OIDC. This confirms genuine model responses on Vercel. The tools called and any untraced figures in those answers were not recorded from this session.

Not yet verified:

- A recorded real-model run with tool and untraced-figure detail. This session's network does not allow `ai-gateway.vercel.sh`. `npm run assistant:live-check` runs the five synthetic checks (Strategy, Risk, Finance, a cross-engine ONE question and the same question on the second workspace) and fails unless every answer used the right engine tools, has no untraced figure and differs between workspaces.
- Firefox and Safari. Only Chromium is installed here.
- Cloud workspace answers against a real Supabase project with two organisations. This needs project access.
- The Vercel deployment of the function.

## Still to decide

- Confirmation of the gateway prices used for the cost estimate. Owner.
- Whether workspace records may go to the hosted provider, and on what terms. Owner decision with legal review.
