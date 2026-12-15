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
- Training page eval display: eval block holds cluster-level numbers copied into all 11 building types — show **one summary block labelled "default cluster over 2 days"** (reward, baseline reward, grid cost, baseline cost, energy shared, with % changes where meaningful), not a per-building-type table.
- Hide solar-utilization and renewable-share metrics wherever eval numbers appear when 0.0 or missing (avoid misleading placeholders).
- Show base-rules type (price-aware vs legacy) in version details so v3 models are distinguishable at a glance.

## Decisions, constraints & rationale

- Project relocated from nested `project/` folder to workspace root so Bolt terminal/preview finds `package.json` — do not re-nest.
- Supabase connection via root `.env` (keep out of memory and commits).
- DB tables: saved runs, saved comparisons, MARL model registry; four migrations applied.
- MARL runtime: app uses **marlV5.ts** for `marl-energy-v3` models — 15 observations (12 original + hours-to-peak, cloud cover, remaining-irradiance fraction), price-aware base rules (8 params) with learned residual, pure functions of cluster state, parity-tested with the Python training env.
- **v2 backward compatibility kept by user decision**: loader accepts both `marl-energy-v2` and `marl-energy-v3`; v2 models run the existing 12-obs path unchanged and serve as a regression check on engine changes.
- Model loader reads residual bounds and base-rules block from the model file (v2 keeps hardcoded bounds); `legacy` base rules fall back to the original champion rules.
- v3 base actions map to engine semantics: battery kW = tanh(a0)×20 kW (charge+), exportPref/sharePref = sigmoid; off-peak grid-charging uses the engine's pre-charge-from-grid path; cloud/irradiance values come from the engine's weather code to match training.
- Off-peak grid price tier: 0.08 off-peak / 0.12 normal / 0.28 peak; shared (export) limit 15 kW; 15-min timestep, 96 steps/day.
- User has downloaded the exported `marl_model.json` (1,257 KB, 11 policies, price-aware base rules) from Colab; upload via training page will make it active — no sample model needed.
- Persistence wiring not yet smoke-tested end to end (save/load round-trip is a proposed next step).

## Open questions & assumptions

- Schema matches persistence layer — verified by type-check only, not runtime round-trip.
- Future auth/user-scoped data: undecided (currently deliberately shared).
- Model training/registration workflow not yet exercised; DB has no stored models.