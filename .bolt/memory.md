# Project memory

## Product intent & audience

- Energy simulation web app comparing control strategies on a microgrid/building cluster: **Baseline** (rule-based champion) vs **MARL** (multi-agent RL) vs **MPC**.
- Users save simulation runs (settings, results, hourly chart data), save strategy comparisons, and manage a registry of trained MARL model versions (one active).
- No authentication: data shared by design (RLS with open policies). Keep references to secure storage/config; never store credentials in memory.

## Brand personality & voice

- Technical, analytical tooling; tone practical and outcome-focused.

## Visual design & UX direction

- React SPA; hourly time-series charting of simulation results is a core surface.
- Comparison views (Baseline/MARL/MPC side-by-side) and saved-run/library browsing implied by persistence schema.
- Training page eval display: show **one summary block labelled "default cluster over 2 days"** (reward, baseline reward, grid cost, baseline cost, energy shared, with % changes where meaningful), not a per-building-type table (eval numbers are cluster-level copied into all 11 building types).
- Hide solar-utilization and renewable-share metrics wherever eval numbers appear when 0.0 or missing (avoid misleading placeholders).
- Show base-rules type (price-aware vs legacy) in version details so v3 models are distinguishable at a glance.

## Decisions, constraints & rationale

- Project relocated from nested `project/` folder to workspace root so Bolt terminal/preview finds `package.json` — do not re-nest.
- Supabase connection via root `.env` (keep out of memory and commits). Three tables actively used: saved runs (demo runs auto-save, saved runs listed in library), saved comparisons (auto-saved), MARL model registry.
- User has uploaded the exported trained model via the training page; it is active and working on the Live Simulation page. No sample model needed.
- MARL runtime: app uses **marlV5.ts** for `marl-energy-v3` models — 15 observations (12 original + hours-to-peak, cloud cover, remaining-irradiance fraction), price-aware base rules (8 params) with learned residual, pure functions of cluster state, parity-tested with the Python training env.
- **v2 backward compatibility kept by user decision**: loader accepts both `marl-energy-v2` and `marl-energy-v3`; v2 models run the 12-obs path unchanged as a regression check.
- Model loader reads residual bounds and base-rules block from the model file (v2 keeps hardcoded bounds); `legacy` base rules fall back to the original champion rules.
- v3 base actions map to engine semantics: battery kW = tanh(a0)×20 kW (charge+), exportPref/sharePref = sigmoid; off-peak grid-charging uses the engine's pre-charge-from-grid path; cloud/irradiance values from the engine's weather code to match training.
- Off-peak grid price tier: 0.08 off-peak / 0.12 normal / 0.28 peak; shared (export) limit 15 kW; 15-min timestep, 96 steps/day.
- MPC: real optimization solver, 12-hour horizon, weather/demand forecasts, replans every 15 min, falls back to baseline rules if solver not yet loaded. Verified working.
- **Known bug (fix pending)**: the 24-hour Baseline vs MARL comparison page creates an internal fresh simulation that does not receive the active trained model — its "MARL" numbers come from the built-in heuristic, not the uploaded model, and those wrong numbers are auto-saved to the DB. Fix: pass the active model to internal simulation copies (same pattern already used for the MPC optimizer). Also update page wording ("MARL heuristic" → trained model), then re-run/re-save a comparison after the fix.

## Open questions & assumptions

- Persistence wiring not yet smoke-tested end to end (save/load round-trip proposed next step); schema verified by type-check only.
- Future auth/user-scoped data: undecided (currently deliberately shared).
- Model training/registration workflow exercised once via upload; DB registry otherwise untested for multi-version flows.