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

## Forecast periods
- TypeScript, ESLint (0 warnings): pass
- Vitest: 201 tests pass, including 12 new period tests. Monthly sums of every flow equal the annual figures and year-end balances equal the annual balances, with a zero balance check in every month, across all scenarios and with business units, tranches and a revolver. Hand checks: with weights of 1 for January to September, 3 for November and 6 for December, December revenue is 6 ÷ 19 of the year and receivables at the end of October have moved 10 ÷ 19 of the way to their closing balance; fixed costs, depreciation and interest are a twelfth each month; dividends fall in the chosen month and debt repayment in the last. Quarters and years are sums of months. A year ending with positive cash but negative within it is reported. Months of a year starting in April are named from April of the previous calendar year. Seasonality is read from the latest complete year of monthly actuals, from quarterly actuals split evenly over each quarter, and refused with a reason for annual, incomplete or negative data. Forecasts saved before periods existed read as annual.
- Browser journey (Chromium, production build, guest): imported twelve months of 2025 actuals with revenue of 50 a month to September, then 100, 200 and 250, mapped them and passed every check. On the illustrative forecast, the monthly view took its seasonality from those actuals (5%, 10%, 20% and 25% shares shown) and stated that every month adds back to the annual statements. With dividends paid in January, cash in 2027 fell to 15.4 in September against 18.7 at the year end, and the quarterly view showed the same totals. Saved and approved; ONE showed the lowest quarter-end cash of GBP 12.3m in Q3 2031 and the report described the phasing and its source. Mobile width 375 px with no horizontal overflow. No page errors.

## Sensitivity and value
- TypeScript, ESLint (0 warnings): pass
- Vitest: 210 tests pass, including 9 new tests. The tornado moves each driver both ways from the scenario value (fixed costs of 4 move by 10%, 0.4) and ranks by swing, leaves out drivers with no effect on the measure chosen and moves every business unit together. The value grid centres on the scenario value and is undefined where growth reaches the cost of capital. The seeded generator repeats for the same seed, triangular draws stay within their range with a mean of (low + high) ÷ 3, and simulations repeat for the same seed and change with another. Hand checks: contribution of 40% less 18% gives EBITDA break-even 4 ÷ 0.22 = 18.2 and EBIT break-even 10 ÷ 0.22 = 45.5; economic profit in the first year is NOPAT of 9.99 less 9% of invested capital of 78.9. Forecasts saved before these settings read with the defaults, and a range above zero on its lower side is refused.
- Browser journey (Chromium, production build, guest): the tab with no forecast linked to the statements tab. On the illustrative forecast the tornado ranked cost of capital first (enterprise value 180.1 at 7% and 98.6 at 11%, the same as the grid cells), the break-even table showed a 57.1% margin of safety in 2027, and economic profit had a present value of 16.4. Ranges of −4 to +2 points on growth and −3 to +2 on gross margin gave enterprise value of 101.5 to 140.1 (10th to 90th percentile of 500 runs) and no run with a shortfall. Saved and approved; ONE and the board report showed the most sensitive driver and the simulated range with the statement that it describes the ranges entered. Mobile width 375 px with no horizontal overflow. No page errors.

## Budget and variance
- TypeScript, ESLint (0 warnings): pass
- Vitest: 223 tests pass, including 13 new tests. An adopted annual budget matches the forecast's EBITDA and net income; a monthly budget for a year starting in April runs 2026-04 to 2027-03 and adds back to the first year's net income; quarters are labelled by financial quarter. A budget file in thousands is stored in millions; missing columns and blanks are read as zero and listed; a bad month, a repeated period and a non-number reject the whole file with row numbers; mixed frequencies, unknown columns and dates stored as dates are refused. Monthly actuals against a quarterly budget compare only whole quarters. A different currency or year start is refused. Hand check of the bridge: budget revenue 100 at 40% margin against actual 110 at 36.4% gives revenue at budget margin +4.0 and gross margin rate −4.0, and the steps add up exactly to actual EBITDA and actual net income.
- Browser journey (Chromium, production build, guest): six months of actuals in thousands imported and mapped; adopting the annual forecast (2027 to 2031) said no period was held in full in both. A file with month 13 was rejected with its row number. A monthly budget file in thousands was previewed with its notes and used: year to date through June 2026 showed revenue 7.05 against 6.60 (favourable 6.8%), cost of sales adverse, EBITDA 1.12 against 1.14 (adverse 1.8%). The bridge read budget EBITDA 1.14, revenue at budget margin +0.18, gross margin rate (0.14), operating costs (0.06), actual EBITDA 1.12, and the net income bridge added depreciation, interest and tax. Choosing March showed that month alone. Saved and approved; ONE showed EBITDA GBP 1.12m against GBP 1.14m budget (adverse GBP 0.02m) and the board report showed the budget, actual and variance table. Mobile width 375 px with no horizontal overflow. No page errors.

## Translation of foreign net assets
- TypeScript, ESLint (0 warnings): pass
- Vitest: 229 tests pass, including 6 new tests. Hand check: USD net assets of 40 with 5 kept each year, opening rate 0.82, average 0.80 and closing 0.78 give a first-year difference of 40 × (0.78 − 0.82) + 5 × (0.78 − 0.80) = −1.7; the second year adds 45 × (0.72 − 0.78) + 5 × (0.72 − 0.75). Net income, cash, retained earnings and enterprise value match the same forecast without net assets, and every scenario balances and reconciles. With no closing rates the average rates stand in and a warning says so. A 10% rate shock scales the difference by 1.1. Units in the reporting currency carry no translation. Monthly phasing recognises the reserve in the last month and every month balances. Drafts saved before these fields read with zero net assets and no closing rates.
- Browser journey (Chromium, production build, guest): illustrative forecast split into a GBP unit and a USD unit at average rates 0.80 and 0.78. Entering USD 40m of net assets and USD 5m kept each year raised the warning about missing closing rates; entering an opening rate of 0.82 and closing rates of 0.78 and 0.72 cleared it. Enterprise value stayed at 133.7. The translation reserve ran (1.70), (4.70), (5.00), (5.30), (5.60) to 2031, net assets were USD 65.0m or GBP 46.8m at the closing rate, and a 10% move was worth GBP 4.7m of equity. The balance sheet showed the translation line in assets and the reserve in equity, with the balance check at zero in every year. Saved and approved; ONE showed the translation reserve of −GBP 5.6m by 2031 and the board report gave the net assets, reserve and 10% sensitivity. Mobile width 375 px with no horizontal overflow. No page errors.

## Revolving facility within the year
- TypeScript, ESLint (0 warnings): pass
- Vitest: 233 tests pass, including 4 new tests. With a 40m facility and 25m minimum cash, revenue weighted to the year end and dividends in month 2, every month ends at or above 25m, every month balances, monthly drawings add back to the annual revolver movement and the year-end debt matches the annual model. Estimated interest equals 6% a year on each month-end drawing above the opening balance, one twelfth a month. Switched off, debt holds until the last month and cash dips below the minimum. With a 2m limit the facility stops at its limit, cash falls below zero in November 2030 and the warning says the facility is drawn to its limit. Drafts saved before the setting read with it off; new forecasts start with it on.
- Browser journey (Chromium, production build, guest): illustrative forecast with a 40m facility, 25m minimum cash, monthly phasing, dividends in February and November and December weighted 3 and 6. Month-end cash held at 25.0 throughout; the facility peaked at 9.2 in October 2027 against 6.3 at the year end, up to 12.6 in October 2031, with estimated extra interest of 0.45 in 2027 and about 0.2 a year after. Switched off, the lowest cash was 15.8 in October 2027. Enterprise value and the headline figures did not change either way. Saved and approved; ONE showed the facility peaking at GBP 12.6m within the year (Oct 2031) and the board report gave the peak and 1.23m of estimated interest not charged in the statements. Mobile width 375 px with no horizontal overflow. No page errors.

## Real options
- TypeScript, ESLint (0 warnings): pass
- Vitest: 240 tests pass, including 7 new tests. With no yield, the lattice value of a defer option on 100 at a cost of 100 over 3 periods at 30% volatility and 5% matches the Black–Scholes call within 0.1, and 200 and 400 steps agree within 0.05. With a yield the lattice value is at least the European value and the immediate payoff, and a deep in-the-money option with a high yield is exercised now. Expand, contract and abandon are worth at least their immediate payoff and more at higher volatility, and abandonment far above project value is exercised now. Negative project value, zero scale, contraction above 100% and invalid lattice probabilities are refused with a reason. On a project of −100 then 25 a period for five periods at 10%, the underlying is the present value of the later flows and expanded NPV is static NPV plus the option. Appraisals saved before real options read with none, and an option on a deleted project is refused.
- Browser journey (Chromium, production build, guest): project of −100 then 25 a period for five periods at 10%, static NPV (5.23). A 2-period option to defer at 30% volatility and 4% was worth 16.90 against a Black–Scholes value of 16.91, with convergence ±0.011 and the advice to wait. Abandonment for 70 was worth 3.45 (expanded NPV (1.78)); expansion by 40% for 30 was worth 11.99 (expanded NPV 6.76); expansion by 0% was refused with the reason. Values rose with volatility at 20%, 30% and 40%. Saved and approved; ONE showed expanded NPV 16.9m against −5.2m static and the board report listed the option with its result and the volatility assumption. Mobile width 375 px with no horizontal overflow. No page errors.

## Finance framework library
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 246 tests pass, including 6 new tests. Framework ids are unique and the counts shown in navigation equal the catalogue. Every calculator has a catalogue entry. All 16 areas and every method named in brief §9.7 are present. Every Lumina F link points to an existing tab. The new calculators match hand calculations: the original Altman Z, Z′ and Z″ scores (with safe, distress and grey zones), EOQ of √25,000 for demand 1,000, order cost 50 and holding cost 4, CVP of 750 units for target profit with break-even 500 and margin of safety 37.5%, ABC of 3,750, 10% compound growth, a 25% common-size share, a 9% sustainable growth rate, and a two-asset portfolio return of 6% with standard deviation 11.18%. Invalid inputs are refused.
- Browser journey (Chromium, production build): navigation and the sidebar show Finance 89, the category list shows the 17 groups, the Z′ score of 1.9655 is shown as grey zone with the statement that it is not a probability of default, and the Real options entry links to Investment appraisal. Financial stress testing links to Sensitivity and value, and comparable company analysis is marked for structured analysis. A 375 px mobile width shows no overflow and the page has no errors.

## Strategy framework library
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 249 tests pass, including 3 new tests. Every method in the brief's §7.5 list is present, no two strategy names normalise to the same text, every strategy method has conditions for use, limitations and at least one related method that exists and is not itself, and every Lumina S link points to an existing tab.
- Browser journey (Chromium, production build): navigation shows Strategy 80. The strategy canvas entry shows its source, the link to Strategic diagnosis, when to use it, limitations and alternatives, and three related methods. Choosing VRIO from the VRIN entry opens VRIO and clears the filter. A 375 px mobile width shows no overflow and the page has no errors.

## Strategy visual workspaces
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 255 tests pass, including 6 new tests. BCG cells follow the user's cut-offs, inclusive at the line, with revenue weights and notes. Ansoff cells and the diversification note are checked. Scorecard progress works for rising and falling measures, and the checks find empty perspectives, missing owners, measures and initiatives, unlinked objectives and downward links; links to missing objectives are refused. 7S has 21 pairs, rejects unknown pairs and ranks elements by conflicts then tensions. A scenario response is robust only when acceptable or strong in all four scenarios, fragile when it fails in one, and not fully assessed when a rating is missing. Every workspace name matches a catalogue entry.
- Browser journey (Chromium, production build): BCG placed Core as cash cow (60% of revenue), Cloud as question mark and Legacy as dog. Ansoff flagged 80% of investment in diversification. The scorecard drew Retain customers leading to Grow margin, showed 40% progress on margin from 10% to 12% against 15%, and listed the missing perspectives and owners. 7S recorded 3 of 21 pairs with Strategy the most strained. Scenario responses were classed as robust and fragile, and the text export included the workspace. A 375 px mobile width shows no overflow and the page has no errors.

## Risk framework library
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 257 tests pass, including 2 new tests. Every method in the brief's §8.8 list is present, and every risk method has conditions for use, limitations and related methods that exist.
- Browser journey (Chromium, production build): navigation shows Risk 71, the Delphi entry shows its 1963 source and guidance, and the related link from ALARP to cost-benefit analysis opens the finance library at that method. A 375 px mobile width shows no overflow and the page has no errors.

## Bowtie analysis
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 260 tests pass, 3 of them new. They cover the verification rule (evidence, date window, failure), the findings and the refusal of controls on missing paths or with missing or circular dependencies.
- Browser journey (Chromium, production build):
  - Built a loss-of-containment bowtie with two threats, one consequence and three controls. One control is effective with evidence, one has failed and one depends on the failed control.
  - The tiles show 1 of 3 verified and 1 failed. The findings list the single-control path, the unverified path, the missing mitigating control, the failure, the missing owner, the escalation factor without a safeguard and the failed dependency.
  - The SVG export downloads with the diagram content.
  - A 375 px mobile width shows no overflow and the page has no errors.

## Quantitative risk analysis
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 267 tests pass, 7 of them new. They cover:
  - the normal and Poisson inverses against reference values
  - the lognormal fit to P10 and P90
  - simulated expected loss within four standard errors of the exact value
  - reproducibility by seed
  - value at risk and expected shortfall on known data
  - the exceedance curve
  - correlation raising the tail without changing the mean
  - treatment net benefit
  - refusal of scenarios with no basis or inconsistent severities
- Browser journey (Chromium, production build):
  - An empty scenario is refused, with a reason for the name and for the basis.
  - Two scenarios give expected annual loss of GBP 328,713, within sampling error of the exact GBP 337,247.
  - The 95% value at risk is GBP 1,360,329; with the next seed it is GBP 1,365,092.
  - The stress case, the treated case and the ransomware treatment's net benefit of GBP 73,623 all display.
  - The disclosures list the run count, seed and independence assumption.
  - Changing a setting marks the results as stale.
  - A 375 px mobile width shows no overflow and the page has no errors.

## Control assurance and indicators
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 273 tests pass, 6 of them new. They cover:
  - each assurance status
  - sample, exception and rationale rules
  - indicator classification in both directions
  - breach duration from the first consecutive breach
  - escalation on duration and at tolerance
  - threshold order and duplicate dates
  - the summaries
- Browser journey (Chromium, production build):
  - A test with one exception concluded effective is refused until a rationale is given. The control is then assured, with 1 of 25 exceptions and its next test due in three months.
  - A control with no design rating shows a design gap.
  - An indicator with tolerance below appetite is refused.
  - Five readings classify correctly. The page shows 68 days beyond appetite since 2026-10-15, with escalation due to the risk committee, on a chart with threshold lines.
  - A 375 px mobile width shows no overflow and the page has no errors.

## Incidents and actions
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 277 tests pass, 4 of them new. They cover:
  - the closure rules
  - date and near-miss loss checks
  - escalation rule choice and its due, overdue, escalated and late states
  - feedback to linked risks over 12 months
  - the summary
- Browser journey (Chromium, production build):
  - A severity 4 fraud incident linked to a register risk and a control shows escalation to the executive committee as overdue, and the Closed stage is unavailable.
  - Once the root cause, a completed action with evidence, a failed control reassessment, lessons and closure evidence are recorded, it closes and the row shows it as escalated.
  - The risk review summary on the incidents page and on the risk in the register show the incident, the loss of 48,000, the control failure and the lesson.
  - A 375 px mobile width shows no overflow and the page has no errors.

## Risk matrix
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 283 tests pass, 6 of them new. They cover:
  - 3 × 3 grouping and bands
  - full and partial appetite overlay
  - positions at a date from history
  - movement
  - filters and the overlay limit
  - positions recorded on import
  - the legacy redirects
- Browser journey (Chromium, production build):
  - `/app/risk/alerts` opens indicators and `/app/risk` opens the Risk studio.
  - After importing six risks, the 5 × 5 cell at likelihood 3, impact 4 is labelled High and above appetite and drills down to its four risks.
  - The 3 × 3 transitions view filtered to Retail draws arrows from inherent to residual to target.
  - The movement table shows "not recorded" for risks with no position before the chosen date.
  - A 375 px mobile width shows no overflow and the page has no errors.

## Market observatory comparison
- TypeScript, ESLint (0 warnings), production build: pass. The map data is a separate 38.6 KB gzip chunk loaded only by this page.
- New dependencies: `world-atlas` 2.0.2 and `topojson-client` 3.1.0 (both ISC licence; the boundaries are Natural Earth public domain), plus `@types/topojson-client` for development.
- Vitest: 287 tests pass, 4 of them new. They cover:
  - coverage, change and map-year values with gaps left empty
  - the quality notes
  - class breaks
  - the projection, including antimeridian unwrapping
  - coordinates for every market
- Browser journey (Chromium, production build): `vite preview` does not run the serverless proxy, so synthetic fixture responses stood in for it.
  - A failed market (Brazil) is named and left out.
  - Five markets show map-year values, first and last observations, change, coverage and "1 of 10 years missing" where a year is absent.
  - The source, provider update date, period and retrieval time are shown.
  - Selecting Singapore adds its point to the map.
  - A 375 px mobile width shows no overflow and the page has no errors.
- Live data could not be fetched from this environment because the network policy does not allow the World Bank and IMF hosts. The production proxy is unchanged apart from the added `published` field.

## Proprietary framework registry
- TypeScript, ESLint (0 warnings), production build: pass
- Vitest: 290 tests pass, 3 of them new. They cover:
  - an empty starting state
  - the authorisation rules
  - a required source for each construct
  - reading the latest valid version per record and counting unreadable ones
  - only authorised frameworks being listed, per library
  - the rights-holder label on exports
- Browser journey (Chromium, production build), using placeholder text only:
  - The library shows none authorised and the registry shows none registered.
  - Authorising without a prompt, an authoriser, a date and terms is refused with reasons, and a construct without a source is refused.
  - Once complete, the framework saves with its authorisation shown.
  - It appears in the strategy library with the rights-holder notice, and not in the risk library.
  - A 375 px mobile width shows no overflow and the page has no errors.

