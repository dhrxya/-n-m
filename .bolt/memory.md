# Project memory

## Product intent & audience

- Energy simulation web app comparing control strategies on a microgrid/building cluster: **Baseline** (rule-based champion) vs **MARL** (multi-agent RL) vs **MPC**.
- Users save simulation runs (settings, results, hourly chart data), save strategy comparisons, and manage a registry of trained MARL model versions (one active).
- No authentication: data shared by design (RLS with open policies). Keep references to secure storage/config; never store credentials in memory.

## Brand personality & voice

- Technical, analytical tooling; tone practical and outcome-focused. Emphasis on "honest labeling" — real vs simulated data must always be clearly distinguished.
- Solar-focused identity: landing logo is being replaced (key icon was unsuitable) with a **sun symbol** as the brand mark.

## Visual design & UX direction

- React SPA; hourly time-series charting of simulation results is a core surface.
- Comparison views (Baseline/MARL/MPC side-by-side) and saved-run/library browsing implied by persistence schema.
- Training page eval display: one summary block labelled "default cluster over 2 days" (reward, baseline reward, grid cost, baseline cost, energy shared, % changes), not per-building-type tables.
- Hide solar-utilization and renewable-share metrics wherever eval numbers appear when 0.0 or missing.
- Show base-rules type (price-aware vs legacy) in version details.
- Weather Impact page: green "Real data · Open-Meteo" vs amber "Simulated fallback" badge; simulated hours get dashed timeline borders. Cloud slider framed as solar "what-if scenario"; temperature follows the real forecast, not the slider.
- Location picker ("Real Weather Location" card): type → find → select worldwide; applies immediately app-wide. Persisted locally in the browser (per-device, not DB). Default location: **Chennai, India** (13.08, 80.27, Asia/Kolkata).
- **Landing flow** — two paths only: "Launch simulation" (one-click, defaults) and **"Config"** button that opens the app directly on Settings without starting a simulation. Methodology is being **fully removed**: landing button, sidebar entry, page, and routes all go away (user confirmed removal, superseding the earlier "keep as text link" idea).
- **Settings layout fix**: content should be centered in the workspace and use more of the available width — the current left-aligned layout leaves a large empty area on the right. Keep card order, controls, header, saved runs, weather location, and building editor; content shrinks responsively on smaller screens.
- Settings and all config surfaces share the same building editor and location picker components so they behave identically.

## Decisions, constraints & rationale

- Project relocated from nested `project/` folder to workspace root so Bolt terminal/preview finds `package.json` — do not re-nest.
- Supabase connection via root `.env` (keep out of memory and commits). Three tables: saved runs, saved comparisons (auto-saved), MARL model registry.
- User uploaded the trained model via the training page; it is active and working on the Live Simulation page. No sample model needed.
- MARL runtime: **marlV5.ts** for `marl-energy-v3` — 15 observations (12 original + hours-to-peak, cloud cover, remaining-irradiance fraction), price-aware base rules (8 params) with learned residual, pure functions of cluster state, parity-tested with Python training env.
- v2 backward compatibility kept by user decision: loader accepts both `marl-energy-v2` and `marl-energy-v3`; v2 uses 12-obs path as regression check.
- Model loader reads residual bounds and base-rules block from the model file (v2 keeps hardcoded bounds); `legacy` base rules fall back to original champion rules.
- v3 base actions: battery kW = tanh(a0)×20 kW (charge+), exportPref/sharePref = sigmoid; off-peak grid-charging uses engine's pre-charge-from-grid path; cloud/irradiance from engine weather code to match training.
- Off-peak grid price tier: 0.08 off-peak / 0.12 normal / 0.28 peak; shared (export) limit 15 kW; 15-min timestep, 96 steps/day.
- MPC: real optimization solver, 12-hour horizon, replans every 15 min, falls back to baseline rules if solver not loaded. Verified working.
- **Weather**: Open-Meteo integration (free, no API key) — 2 days past + 5-day forecast; real cloud cover drives solar via MARL-trained math; real measured sunlight tunes the solar curve; MPC forecasts read the same source. Dedicated weather service module + engine accepts a weather provider via hook. Network failure → simulated fallback, clearly labeled. Saved runs record config, so no DB changes. Solar-impact cards use the engine's actual solar curve; cloud slider doesn't change temperature.
- Default weather location changed from Boston to Chennai per user request; persistence stays browser-local by design.
- Preview sandbox may block outside network requests (as with Supabase "Failed to fetch") — expected fallback badge in preview only.
- **Setup-screen superseded, methodology removed**: the scrolling setup wizard was replaced by "Config → Settings"; the Methodology page is now being deleted entirely (user decision: avoid duplication and unused pathways).

## Open questions & assumptions

- Persistence wiring not yet smoke-tested end to end (save/load round-trip proposed next step); schema verified by type-check only.
- Future auth/user-scoped data: undecided (currently deliberately shared).
- Model registry untested for multi-version flows beyond one upload.
- Open-Meteo integration verified by typecheck/build only; real-data path not yet visually confirmed outside the sandbox.
- Possible future enhancement (offered, not requested): showing current city on the Weather page with an edit shortcut.
- Sun logo design details (style, glow, sizing) not yet user-confirmed — keep existing container styling for consistency unless directed otherwise.
- **Known bug (fix pending)**: 24-hour Baseline vs MARL comparison page creates an internal fresh simulation that doesn't receive the active trained model — its "MARL" numbers come from the built-in heuristic and are auto-saved to the DB. Fix: pass active model to internal simulation copies (same pattern as MPC optimizer); update wording ("MARL heuristic" → trained model); then re-run/re-save a comparison.