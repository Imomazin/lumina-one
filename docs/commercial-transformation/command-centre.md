# Command centre

`/app/overview`, rebuilt on 2 January 2027. Every figure on the page comes from the versions saved in Lumina S, Lumina R and Lumina F for the active scenario, or from recorded corrective actions. The logic is in `src/core/commandCentre.ts`; it estimates nothing and calls no model. Where an engine holds no data the page says what is missing and links to where it is entered.

## Sections

| Section | Source |
| --- | --- |
| Executive decision brief | Findings where a recorded limit, covenant, deadline or budget is exceeded, then items to watch. Each has Investigate (opens the engine), Start corrective action (only where the engine suggests one; opens the lifecycle in that engine) and Ask Lumina. The summary sentence is built from the counts. Board readiness checks follow |
| Engine cards | Headline of each engine's current version, as before |
| Decisions awaiting approval | Saved versions without an approver, results awaiting independent verification, results returned for retest |
| Interventions: actual against anticipated | Each corrective action's baseline, approved target and latest reported result |
| Decision dependencies | Chosen options and resource use, risks above appetite, free cash flow and value for the scenario |
| Strategic priorities and implementation | Scenario objective, objective progress, milestones, KPIs and assumptions |
| Opportunities and threats | Counts and findings from the saved strategic diagnosis |
| Evidence quality and data freshness | State, age, sources cited and data checks of each engine's version |

Model detail, the risk matrix, the cash flow chart, delivery and exceptions, search and activity remain below.

## Assistant

Ask Lumina opens the assistant on the user's workspace with a question placed in the input. It is not sent until the user presses send, so the existing consent step for hosted models still applies. The question asks the model to explain the saved figures and not to calculate new ones.

## Limits of the data model

- An option is linked to an investment only when the Lumina F appraisal holds a project with the same name. No other link between options, risks and cash flows is recorded, and the page says so rather than drawing one.
- Without a saved option portfolio the leading scored opportunity is shown and resource use is not known.
- Analysis runs at organisation and scenario level. Business unit, project and programme views need those fields carried in saved versions, which they are not today. Adding them means changing the version packets and engines and needs a separate decision.
- The investment appraisal has no currency field, so its values are shown without one.

## Verified

- 9 new tests for the logic and sections, plus the full suite: 415 tests passing, lint and types clean, build passing.
- Chromium against a guest build seeded with the synthetic Fenmoor workspace from `src/assistant/fixtures.ts`: all sections render with no NaN or undefined values. The option named in Lumina S links to the matching appraisal project. Ask Lumina places the question in the input and sends nothing.
- axe-core with the WCAG 2.2 AA tags: no violations in dark, light and phone views or on an empty workspace, and no horizontal overflow.

Not verified: the page against cloud records in a live Supabase organisation.
