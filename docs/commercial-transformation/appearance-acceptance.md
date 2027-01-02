# Compact typography and true-black appearance

This change is deliberately isolated from the commercial transformation branch so it can be reviewed and merged without changing the production deployment.

## Acceptance criteria

- On dark appearance, the main page canvas, workspace shell, navigation rail, pillar canvas, public landing and authentication background must be RGB (0, 0, 0). Use neutral, differentiated raised surfaces only where needed; never use navy or slate as a substitute for black. Maintain clear border and focus contrast. Preserve meaningful status colours and artistic engine highlights.
- Reduce the normal Tailwind type scale and custom authored font sizes by two CSS pixels at the default browser root size, without shrinking spacing, tap targets or controls. Maintain readable existing micro-labels: do not reduce sizes already 10px or smaller, and floor reduced 11px labels at 10px. Retain zoom and responsive reflow. Apply to public, authenticated and demo surfaces, all three engines, calculators, reports, assistant and framework libraries, including charts.
- Keep ONE purple and distinguish strategy blue, risk red and finance yellow/gold. Use saturated accents on dark backgrounds and deeper colour variants with tested contrast in light appearance; never use colour alone to indicate state or severity. Keep red and positive/negative status semantics meaningful.
- The existing light toggle does not yet constitute a full light design: many legacy pages still have baked dark text/background combinations. Complete semantic theme-token migration in the commercial work before declaring the light appearance complete. Confirm appearance persistence and system preference behaviour.
- Verify actual computed colours and font sizes at 1440, 834 and 390px viewports. Capture every route in the commercial surface inventory in both appearances and inspect loading, empty, error, selected, modal, disabled and hover/focus states. Include the full assistant and its drawer. Test keyboard navigation, 200% zoom, tabular data, responsive wrapping and print reports. Update visual baselines only after review, not simply because the old images differ.
- Run build, lint, unit tests, route crawl and accessibility checks. Keep database, authentication, assistant provider and calculation behaviour unchanged. Do not deploy to production until the full commercial release gate is satisfied.

## Live integration release handoff

PR #52 implements the full-width layout and established light theme on the live integration branch. This commercial design branch now ports the same wide rails and deep engine visual pigments, while preserving its new assistant and auth changes. Port and reconcile the shared light appearance in PR #52 before merging; do not overwrite the newer commercial logic. The full-page assistant should occupy the available workbench width, not a fixed 5xl panel. Pure black means computed RGB(0,0,0) for dark canvas. Apply responsive checks at 390, 834, 1440, 1920 and 2560px and rerun after all commercial routes are implemented.
