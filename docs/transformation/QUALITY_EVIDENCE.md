# Quality evidence

## Baseline at `160877e` + `main` (20 December 2026)
- TypeScript `tsc -b`: pass
- ESLint `--max-warnings 0`: pass
- Vitest: 81 tests in 12 files pass
- Research rehearsal: 24 synthetic task records exported; replay reproduced 24 of 24 feasibility values and 12 of 12 displayed analysis values
- `npm audit`: 23 findings (3 critical, 14 high, 5 moderate, 1 low)

## Dependencies after `1828712`
`npm audit fix` without force, then zod 3.24.1 to 4.6.7. Findings fell to 9 (1 critical, 8 moderate).

| Package | Severity | Runtime exposure | Action |
|---|---|---|---|
| react-router / react-router-dom | High | Production | 7.12.0 to 7.18.8 |
| zod | High | Production | 3.24.1 to 4.6.7; two `z.record` calls given explicit key schemas |
| vite, rollup, postcss, picomatch, nanoid and other tooling | Critical/High | Build and dev server only | Patched by `npm audit fix` |
| vitest, @vitest/mocker | Critical/Moderate | Test runner only; the vulnerable UI server is not used | Open. vitest 4.1.12 fixes it but npm 10.9.9 fails to resolve its peer set (`edgesOut` error) |
| minimatch under typescript-eslint | Moderate | Lint only | Open; waits on typescript-eslint |

## After `150ba55` and `0c4d8fd`
- TypeScript, ESLint (0 warnings): pass
- Vitest: 92 tests in 13 files pass (81 existing, 11 new)
- Browser journey (Chromium, production build, guest): saved a Lumina R version, approved it, the command centre showed "Residual 6 / 25, within appetite limit of 9, Approved", and the board report showed the same figures with approval state. No page errors. One blocked request to images.unsplash.com (register item W1-009).

## Bundle
Main chunk 812 KB raw / 240 KB gzip after zod 4, 824 KB / 244 KB after `150ba55`.

After route-level splitting (every page, the app layout and the sign-in page load on demand): main chunk 410 KB raw / 121 KB gzip. What remains is React, React Router and the Supabase client, which the authentication provider needs at start-up. Framer Motion left the main chunk with the sign-in page.

Route check on the production build: all 25 top-level routes in ROUTE_INVENTORY.md render with no page errors, and the footer shows the build commit. Blocked requests during the check: images.unsplash.com, assets.science.nasa.gov and upload.wikimedia.org (hotlinked images, W1-009).

## Risk register
- TypeScript, ESLint (0 warnings): pass
- Vitest: 104 tests pass, including 12 new register tests (assurance rule, appetite and summary, heat map, reference numbering, assessment warnings, CSV round trip with formula escaping, template import, whole-file rejection with row numbers, missing columns, duplicate references, older saved versions read as an empty register, ONE output listing risks above appetite)
- Browser journey (Chromium, production build, guest): imported the CSV template, created a risk, added a control and recorded it as assured, saved and approved a Risk version. ONE showed "2 of 2 risks above appetite · 1 of 1 controls assured · 0 reviews overdue · Approved". The board report listed R-002 and R-001 above appetite and did not show bowtie defaults that were never filled in. Mobile width 375 px with no horizontal overflow. No page errors.
- Scores are ordinal ratings, not loss estimates, and the page says so.

## Finance depth
- TypeScript, ESLint (0 warnings): pass
- Vitest: 121 tests pass, including 17 new finance tests. Reference values were computed independently: NPV, IRR of the Excel documentation series (8.663%), MIRR of the Excel documentation series at 10% and 12% (12.609%), the two IRRs of a pump project (25% and 400%), a series with no IRR, payback, profitability index, equivalent annual value, and a rationing case where ranking by index gives a lower NPV than the best combination. The three-statement tests check the balance sheet and cash reconciliation in all four scenarios over ten years, year-to-year links, capped debt repayment, tax losses carried forward, free cash flow against its definition, enterprise to equity value, an undefined terminal value, an opening imbalance and a funding shortfall. Version tests cover older Finance versions, which still load, and invalid forecasts, which are rejected.
- Browser journey (Chromium, production build, guest): started the forecast from illustrative values, switched to the downside case, edited a driver, entered an imbalanced opening balance sheet (warning shown, then corrected), entered an invalid number (rejected with a message), added four projects including one with two IRRs, saved and approved a Finance version. ONE showed "Equity value GBP 36.2m · Downside case · statements balance" and charted the forecast's free cash flow; the board report showed the forecast summary, the appraisal table with "Multiple: 25.0%, 400.0%" and the rationing choice. The five-year DCF tab still works. Mobile width 375 px with no horizontal overflow on both new tabs. No page errors.

## Strategy depth
- TypeScript, ESLint (0 warnings): pass
- Vitest: 134 tests pass, including 13 new option portfolio tests: reversed criteria and weight normalisation, stated ranges, agreement with the existing opportunity score and crossover, tied ranks, dominance, selection under a resource limit, mutually exclusive and prerequisite links, no feasible portfolio, horizon balance and concentration, contradictory link warnings, schema rejection of missing ratings and broken links, and older Strategy versions loading.
- Browser journey (Chromium, production build, guest): seeded the portfolio from the two illustrative opportunities, set resources and horizons, added a third option with a stated range, linked it as mutually exclusive, added a lower-is-better cost criterion, created a second weighting policy. The page recommended "Distribution partner, Acquire regional competitor" using 90 of 100 £m, excluded Direct expansion as mutually exclusive, marked it dominated, reported the overlapping top ranges and the weights at which the leader changes. Hand check: Acquire scores (80×5 + 30×4 + 30×2 + 20×3) / 160 = 4.00 as shown. Saved and approved; ONE showed the recommended portfolio and the report listed the options, the recommendation, the dominated option and the sensitivity. Mobile width 375 px with no horizontal overflow. No page errors.

## Strategy execution
- TypeScript, ESLint (0 warnings): pass
- Vitest: 148 tests pass, including 13 new execution tests (measure progress and state, reversed targets, measure tree loops, milestone dependency loops and date conflicts, blocked milestones, workflow completions counted as done, review dates by cycle, triggers on live initiatives only, funding totals, schema rejection of broken references, older Strategy versions loading) and 1 new test for guest saves in sequence. That test failed before the fix (only the last of three saves was kept) and passes after it.
- Browser journey (Chromium, production build, guest): built a portfolio from the illustrative opportunities, started the register from it, added an objective and a two-level measure tree, approved an initiative with 25 of 30 funding from 15 January 2026, added two milestones with a dependency and a trigger at 8. Sent both milestones to the workflow, which listed them; completed one there and the register showed it done (1 of 2). The page flagged the date conflict, fired "Partner revenue is 5, below 8" and showed the quarterly review overdue. Saved and approved; ONE showed "1 live initiative · milestones 1 of 2 done · 1 overdue · 1 recalibration trigger fired · reviews overdue for I-002" and the report matched. Mobile width 375 px with no horizontal overflow. No page errors.

## Financial data
- TypeScript, ESLint (0 warnings): pass
- Vitest: 168 tests pass, including 20 new data tests. Workbooks written by openpyxl and by LibreOffice (shared strings, compressed parts) are read with the same result; date-formatted periods are read as months and reported; formulas without a saved result, legacy .xls files, non-workbook files and a part with a wrong checksum are refused. The template written by the app reads back unchanged and opens in LibreOffice and openpyxl with the period column kept as text. Import tests cover row errors with row numbers, missing and conflicting columns, repeated balances, mixed period types, thousands separators and negatives in parentheses, refusal and replacement of periods already held, mapping files, financial years starting in April, year-to-date conversion, quarterly totals, translation and unit filters, unbalanced and unmapped checks, the forecast seed against hand-computed values (for example receivable days 146 ÷ 1,200 × 365 = 44.41) and versions with and without actuals.
- Browser journey (Chromium, production build, guest): a CSV with three bad rows was refused with each row named. A two-unit workbook (UK in GBP, Ireland in EUR, FY2024 and FY2025) imported 38 balances; checks listed 15 unmapped accounts and missing EUR rates. A mapping file and two rates cleared every check. Hand check of FY2025: revenue 1,200 + 400 × 0.86 = 1,544 and retained earnings 504 + 250 × 0.86 = 719 as shown, balance check zero. Re-importing the workbook required the replace option. The FY2025 seed set the forecast opening balance sheet and nine drivers, the forecast balanced, and the version was saved and approved. ONE and the board report showed the imported actuals. Mobile width 375 px with no horizontal overflow. No page errors.

## Strategic diagnosis
- TypeScript, ESLint (0 warnings): pass
- Vitest: 175 tests pass, including 7 new diagnosis tests: the VRIO table and the power and interest grid, findings derived from each framework by its rule, coherence checks (unanswered choices, weak capabilities relied on, unaddressed key findings, links to removed findings, strategies citing findings outside their quadrant), horizon balance of options and approved funding with unlinked funding kept apart, readiness counts, an option built from a TOWS strategy that passes the portfolio schema, schema rejection of broken links, and Strategy versions with and without a diagnosis.
- Browser journey (Chromium, production build, guest): profiled an example organisation, added two PESTLE factors, rated buyer power high and new entrants low, built a strategy canvas with the profile's competitors, assessed the brand as a sustained advantage, an e-commerce capability two levels short and an opposed retailer with high power (placed in Manage closely). Coherence reported the unanswered choices, the weak capability relied on and a key finding no strategy addressed. A TOWS SO strategy citing the brand and the online shift created an option in the portfolio with both findings as evidence. Saved and approved; ONE showed "Diagnosis of Example Grocers: 1 S · 1 W · 2 O · 3 T · 1 TOWS strategy, 1 in the portfolio · 4 coherence issues" and the report listed key findings, forces, VRIO, capability gaps and the TOWS strategy with its option. Mobile width 375 px with no horizontal overflow on every section checked. No page errors.

## Units, currency and debt
- TypeScript, ESLint (0 warnings): pass
- Vitest: 189 tests pass, including 14 new tests. One unit carrying the original drivers gives the same forecast and valuation as before; a US unit at 0.80 then 0.75 translates 55 to 44 and 60.5 to 45.4 with a currency effect of 60.5 × (0.75 − 0.80); scenario adjustments reach every unit; a unit with no rate is left out and named, and carried rates are listed; a 10% rate shock moves foreign revenue only; the schema refuses a rate for the reporting currency, duplicate currencies and lower-case codes; forecasts saved before these fields read and balance. Debt tests cover amortising and bullet repayment, repayment in full at maturity, balances after the horizon, interest on opening balances by tranche, revolver drawing to minimum cash and repaying from surplus, a shortfall once the limit is used, and the statements balancing and reconciling in every scenario throughout. Covenant tests check leverage and interest cover with hand-computed headroom (30 ÷ 3 = 10 against EBITDA of 20 gives 50%), breaches with negative EBITDA and no test without interest.
- Browser journey (Chromium, production build, guest): illustrative forecast, then the first unit and first tranche added with enterprise value unchanged at 127.7. A US unit (USD 40, 10% growth) with no rate was named as left out; rates of 0.80 and 0.78 brought it in with 2029 to 2031 listed as carried. A bond of 10 at 8% maturing 2029, a 15m revolver with 5m minimum cash and covenants of 1.0x leverage and 4.0x cover gave a balanced forecast, a 15.0 repayment bar in 2029, covenant passes with headroom and interest cover not tested once debt is repaid. Saved and approved; ONE showed "2 business units · final-year revenue GBP 65%, USD 35%" and the report listed revenue by currency and tranche maturities. Mobile width 375 px with no horizontal overflow after containing the hidden table labels. No page errors.
