# Accessibility audit

Audit of 2 January 2027 against WCAG 2.2 level AA, on the production build served locally. This is an engineering audit, not a conformance claim: no independent assessor has reviewed the product and no accessibility statement has been published.

## Method

`npm run audit:a11y -- <baseUrl> <outFile>` (`scripts/audit/a11y.cjs`) runs on 24 routes. Because `/app` requires sign-in, audit a build made with `VITE_LUMINA_ALLOW_GUESTS=true`; the audit covering the public site, the demonstration, sign-in, the research edition and the main app pages. For each route it:

- runs axe-core 4.14.1 with the WCAG 2.0, 2.1 and 2.2 A and AA rules at 1440 pixels in light and dark appearance and at 390 pixels on a touch profile, after entrance animations settle;
- tabs through the first 40 stops and checks that each focused element changes appearance and is not covered by other content;
- checks for a skip link, horizontal overflow at 320 pixels, endless animation when reduced motion is requested and the page title.

A second script drove the main keyboard journeys and checked 200% zoom (19 checks, all passing after the fixes): skip links, the Ctrl K search dialog, the account menu, the risk grid filter, the assistant drawer, the landing engine selector and motion pause.

## Findings and fixes

| Finding | WCAG | Scope | Fix |
| --- | --- | --- | --- |
| Account menu button had no name on narrow screens and did not report whether it was open | 4.1.2 | Every app page | Hidden text "Account", `aria-expanded`, Escape closes it |
| Search button's name did not contain its visible text | 2.5.3 | Every app page | Name now comes from the visible "Search" text |
| Logo link name did not contain the visible wordmark | 2.5.3 | Landing page | Space added between "Lumina" and "ONE" |
| Risk heat grid used `role="grid"` without grid keyboard support and put `aria-pressed` on grid cells | 4.1.2 | Risk register | Now a labelled group of toggle buttons; axis numbers hidden from assistive technology because each button names its likelihood and impact |
| Scrolling tables could not be reached by keyboard | 2.1.1 | Demonstration, framework registry, market comparison, company financials, cash flow chart, research tables | Focusable labelled regions with a visible focus ring |
| Breadcrumb, empty scenario label and Control Plane heading below contrast minimum | 1.4.3 | Every app page, Control Plane | Lighter text colours |
| Grey secondary text in the research edition at 3.66 against 4.5 required | 1.4.3 | `/research` and `/research/workbench` (128 elements) | `text-gray-500` replaced with `text-gray-400` (about 7:1). Colour classes only; no behaviour, route or content change |
| Every route had the same page title | 2.4.2 | All routes | Title follows the page heading and the current studio tab |
| No skip link | 2.4.1 | Landing page, demonstration, app | "Skip to content" link moving focus to the main region |
| Search dialog opened with focus on Close | 2.4.3 | Every app page | Focus goes to the search box |
| Closing the assistant drawer lost focus, and opening it left focus behind it | 2.4.3 | Every app page | Focus moves to the drawer on open and back to "Ask Lumina" on close |

## Result

After the fixes, all 24 routes report no axe violations in any of the three views, no focus stop lacks a visible change or is covered, no route overflows at 320 pixels, nothing animates endlessly under reduced motion and all 24 titles are distinct. Lighthouse accessibility was 100 on `/`, `/demo` and `/login` before this audit; `/research` was 95 and the contrast fix addresses the one failing audit.

## Not covered

- Screen reader testing with NVDA, JAWS, VoiceOver or TalkBack. Automated tools cannot judge whether announcements make sense.
- Cognitive and content review, such as reading level, error recovery wording and consistency of terms.
- Routes outside the 24 audited, dialogs and states that need data or sign-in to appear (for example signed-in workspaces, the corrective action approval flow with real records and error states of live connectors).
- Charts: SVG charts are present but their text alternatives and data tables were not reviewed one by one.
- `/login` has no skip link because it has no repeated navigation to bypass, and the research pages rely on their `main` landmark for 2.4.1.

An accessibility statement and a conformance claim need a person to complete the screen reader and cognitive review first, and the owner to approve the wording.
