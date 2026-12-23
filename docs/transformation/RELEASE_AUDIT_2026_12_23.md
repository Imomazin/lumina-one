## Lumina ONE release audit, 23 December 2026

Production baseline 482a7dc. This candidate changes the integrated workspaces only. No migration, production write, vendor subscription or live enterprise connection is part of the change.

## Where the decision chain breaks

| Area | Evidence from the deployed code | Change in this branch | Acceptance still needed |
|---|---|---|---|
| Strategy | Diagnosis, opportunity ranking, option comparison and an execution register exist. Task completion can feed milestones when the register opens. Finishing a task alone does not establish improvement. | Capability gaps, late milestones and missed measures suggest an intervention. The owner records the baseline, target and next review. | Carry a specific option and budget through approval, delivery and benefits realisation. Compare against original KPIs after reforecasting. |
| Risk | Appetite, bowties, controls, indicators and incidents have separate views. A residual breach can persist after a treatment task finishes. | Bring each above-limit register risk into review against its category limit. Include event exposure, failed barriers and overdue remedies. | Require a separate reviewer to confirm the control test. Tie residual scores to a new assessment and expose accepted exceptions with expiry. |
| Finance | Ledger import, forecasts, appraisal and budget comparisons exist. A model change can improve NPV without any cash recovery. | Revenue, EBITDA and net income shortfalls retain the budget, actual, currency, scale and period. Negative NPV produces a break-even calculation labelled as a forecast. | Reconcile the reported result to ledger entries for the same scope and duration. Keep forecast improvements separate from realised savings. |
| ONE | Current version selection can fall back to an unapproved draft. Approval supersedes earlier records through sequential writes. The older delivery review compares annual net cash with a forecast. | New actions require one approved version. They retain the source version ID. ONE and Workflow show due and overdue items for the selected scenario. CSV and print include the latest reported outcome. | Make approval atomic and test two simultaneous approvers plus interrupted writes. Exclude draft data from final decisions. |
| Operations | Action tasks and dossiers use different tables. Guests use device storage. | A review and its history save together in one dossier. Misses require a further intervention and date. Generic dossier controls cannot change governed status in this UI. Calendar export is available. | Enforce equivalent transitions on the server. Map owners to members, link tasks and deliver reminders without duplicate alerts. Existing cron success does not prove these new records trigger notifications. |

## Integration checks

The pillar catalogue contains 22 sources. Strategy has eight standard and two manual sources, Risk six standard and one manual, Finance four standard and one manual. Production returned data on 17 of 18 standard probes. World Bank UK GDP initially returned 502 and succeeded on retry. Nigeria also failed on a separate probe. The preview returned UK, US and Nigeria data. The retry uses the same publisher and series, keeps the latest 35 usable observations and returns an uncached error when both attempts fail. This is point-in-time evidence only.

Manual sources are Semantic Scholar, OECD, FRED and GDELT media coverage. GDELT Events is a separate standard feed. Enterprise read and write paths remain unverified. No authorised ERP, CRM or GRC tenant was identified. Before enabling writes, demonstrate a sandbox import, duplicate replay, field mapping, approval, reconciliation and reversal.

## Library and deployment boundaries

The catalogue summary declares 80 Strategy, 71 Risk and 89 Finance entries. The calculator registry has 82 named entries. A framework count does not establish independent computation or execution coverage. The next coverage test should map each framework to inputs, analytical output, a decision, an action and a measurable review where applicable.

Separate deployments remain outside this patch. Strategy 67446b5 uses persisted client state for the route guard. Risk f2caf46 derives connection counts from imported data and includes a predefined advisor conversation. Finance 317913a reads locally stored analysis inputs. Clearly identify separate sessions and example data. Before promoting these as connected workspaces, prove that an authorised user can open the same scenario across devices and that a different organisation cannot access it.

## Evidence and release gates

* Supabase metadata showed row-level security enabled on seven tables with 23 policies. The evidence bucket is private and capped at 10 MiB per object. Three recent daily job runs succeeded. Security advisor reported zero findings. Review the three performance flags for foreign-key indexing, policy evaluation and an unused index. These checks do not prove tenant isolation.
* A synthetic browser exercise on preview 2f0c169 saved and approved a guest risk model. A residual score of 12 against a limit of 9 generated a suggested control exercise. A named action persisted after reload and appeared in ONE, Workflow and Reporting. Entering 10 kept it open and required a revised intervention. Entering 8 closed it with both evidence references visible. The original finding reappeared in suggestions after closure. This branch now suppresses that suggestion for the same version and checks it in the component test. A new approved version can surface the finding again.
* Twelve preview requests returned HTTP 200 for the home page and pillar routes. These were shell checks. Run signed-in desktop and mobile journeys, keyboard navigation, offline recovery and document upload/download with two test organisations.
* Run a full scenario with one action per pillar. Give one a missed target. Verify that the miss stays open, carries a revised action and date, survives refresh and appears in reports. Check a successful retest retains both evidence references. Change scenarios and verify isolation.
* Before live release, verify concurrent edits, a failed save, a read-only member and a second reviewer. Review access to exported evidence. No actual customer records were used for these checks.
* Rollback means reverting the application release. Existing corrective dossiers remain stored. Earlier clients do not understand the new review workflow and should not edit those dossiers.
