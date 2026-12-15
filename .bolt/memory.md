# Project memory

## Product intent & audience

- Energy simulation web app for comparing control strategies on a microgrid/building cluster: **Baseline** (rule-based champion) vs **MARL** (multi-agent RL) vs **MPC**.
- Users save simulation runs (settings, results, hourly chart data), save strategy comparisons, and manage a registry of trained MARL model versions (one active).
- No authentication: data shared by design (RLS with open policies). Keep references to secure storage/config; never store credentials in memory.

## Brand personality & voice

- Technical, analytical tooling; tone practical and outcome-focused.

## Visual design & UX direction

- React SPA; hourly time-series charting of simulation results is a core surface.
- Comparison views (Baseline/MARL/MPC side-by-side) and saved-run/library browsing implied by persistence schema.
- Training page should surface trained-model eval info: base-rules type, reward, grid-cost vs champion; hide solar-utilization/renewable-share metrics when the model file exports 0.0 placeholders (avoid misleading zeros).

## Decisions, constraints & rationale

- Project relocated from nested `project/` folder to workspace root so Bolt terminal/preview finds `package.json` — do not re-nest.
- Supabase connection via root `.env` (keep out of memory and commits).
- DB tables: saved runs, saved comparisons, MARL model registry; four migrations applied.
- MARL runtime: app must use **marlV5.ts** for `marl-energy-v3` models — 15 observations (12 original + hours-to-peak, cloud cover, remaining-irradiance fraction), price-aware base rules (8 params) with learned residual, pure functions of cluster state, parity-tested with the Python training env. **Old v2 models (12 obs) are not compatible** with v3 runtime.
- Model loader should read residual bounds and base-rules block from the model file rather than hardcoding; `legacy` base rules fall back to the original champion rules.
- v3 base actions map to engine semantics: battery kW = tanh(a0)×20 kW (charge+), exportPref/sharePref = sigmoid; off-peak grid-charging uses the engine's existing pre-charge-from-grid path; cloud/irradiance values come from the engine's weather code to match training.
- Off-peak grid price tier: 0.08 off-peak / 0.12 normal / 0.28 peak; shared (export) limit 15 kW; 15-min timestep, 96 steps/day.
- Persistence wiring not yet smoke-tested end to end (save/load round-trip is a proposed next step).

## Open questions & assumptions

- Schema matches persistence layer — verified by type-check only, not runtime round-trip.
- Future auth/user-scoped data: undecided (currently deliberately shared).
- Model training/registration workflow not yet exercised; DB has no stored models — the exported `marl_model.json` (11 policies, price-aware base rules) must be uploaded via the training page to become active.
- Whether to ship a sample/test model for immediate MARL demo: unanswered.
- Whether v2 backward compatibility is needed going forward: unanswered.