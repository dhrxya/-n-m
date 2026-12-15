# Project memory

## Product intent & audience

- Energy simulation web app for comparing control strategies on microgrid/building energy: **Baseline** vs **MARL** (multi-agent RL) vs **MPC** (model predictive control).
- Users can save simulation runs (settings, results, hourly chart data), save strategy comparisons, and manage a registry of trained MARL model versions (with one marked active).
- No authentication: data is shared by design; migrations document this intentionally. Keep references to secure storage/config; never store credentials in memory.

## Brand personality & voice

- Technical, analytical tooling; tone in-app and in assistant summaries is practical and outcome-focused.

## Visual design & UX direction

- React SPA with charts; hourly time-series charting of simulation results is a core UI surface.
- Comparison views (Baseline/MARL/MPC side-by-side) and saved-run/library browsing implied by persistence schema.
- Stack: React, charting library, simulation solver, Supabase client; TypeScript with strict type-checking and production build verification.

## Decisions, constraints & rationale

- Project was relocated from a nested `project/` folder to the workspace root so Bolt's terminal/preview can find `package.json` — do not re-nest.
- Supabase connection configured via `.env` at workspace root (contains credentials — keep out of memory and commits).
- Database has three tables: saved simulation runs, saved comparisons, MARL model registry. Four migrations applied; row-level security enabled with open policies per the shared-data design.
- Persistence wiring not yet smoke-tested end to end (save/load round-trip in UI is a proposed next step).

## Open questions & assumptions

- Assumed schema in migration files matches the app's persistence layer — verified by type-check, not by runtime round-trip test.
- Whether the app needs auth/user-scoped data later (currently deliberately shared) is undecided.
- Model training workflow (how MARL models get registered and activated) not yet exercised.