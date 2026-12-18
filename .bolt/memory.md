# Project memory

## Product intent & audience

- Energy simulation web app comparing control strategies on a microgrid/building cluster: **Baseline** (rule-based champion) vs **MARL** (multi-agent RL) vs **MPC**.
- Users save simulation runs (settings, results, hourly data), save comparisons, and manage a registry of trained MARL model versions (one active).
- No authentication: data shared by design (RLS open policies). Keep references to secure storage/config; never store credentials in memory.
- **Deliverable pivot**: standalone publishable research paper as two files (PDF-ready HTML for print-to-PDF + editable `.docx`-compatible Word file), NOT an in-app page. Website pages/nav unchanged.
- **Paper format confirmed: IEEE** (two-column conference style). Author block left as placeholder per user ("leave it for now").

## Brand personality & voice

- Technical, analytical tooling; practical, outcome-focused. "Honest labeling" — real vs simulated data always distinguished.
- Sun symbol as brand mark (replacing unsuitable key icon).

## Visual design & UX direction

- React SPA; hourly time-series charting is a core surface; comparison views and saved-run browsing.
- Training page eval: single summary block ("default cluster over 2 days"); hide solar-utilization/renewable-share metrics when 0.0/missing; show base-rules type in version details.
- Weather Impact: green "Real data · Open-Meteo" vs amber "Simulated fallback" badges; dashed borders for simulated hours; cloud slider is a solar what-if only (temperature follows real forecast).
- Location picker applies app-wide, persisted browser-local (default Chennai, India; 13.08, 80.27, Asia/Kolkata).
- Landing flow: "Launch simulation" (one-click) and "Config" (opens Settings without simulating). Methodology page fully removed.
- Settings content centered; shared building editor + location picker components across config surfaces.
- **Paper design (IEEE)**: two-column conference layout — title, placeholder author block, abstract, index terms, numbered sections (Introduction, Related Work, System Model, Methodology, Experimental Setup, Results and Discussion, Conclusion), IEEE bracketed references ([1], [2]…), page numbers, print-friendly page breaks. Serif fonts, IEEE figure style ("Figure N" captions below). No mention of app/tooling/AI; framed as pure research study.
- **Paper figures** (static, print-quality vector, from real run data): 24-h dispatch (solar vs demand), cumulative cost curves (3 strategies), grid import by price tier (bars), battery SOC curve, KPI summary (cost reduction, peak reduction, shared energy). Summary strategy tables with % improvement over baseline; experimental-setup table (location, weather, tariffs, battery, timestep).

## Decisions, constraints & rationale

- Project relocated from nested `project/` to workspace root — do not re-nest.
- Supabase via root `.env` (keep out of memory/commits). Tables: saved runs, saved comparisons (auto-saved), MARL model registry.
- User-uploaded trained model is active; no sample model needed.
- MARL runtime **marlV5.ts** for `marl-energy-v3`: 15 observations (+hours-to-peak, cloud cover, remaining-irradiance), price-aware base rules (8 params) with learned residual; pure functions; parity-tested with Python env. v2 loader back-compat kept (12-obs path). Residual bounds/base-rules read from model file; `legacy` falls back to champion rules.
- v3 actions: battery kW = tanh(a0)×20, exportPref/sharePref = sigmoid; off-peak grid-charging via engine's pre-charge path.
- Prices: 0.08 off-peak / 0.12 normal / 0.28 peak; export limit 15 kW; 15-min steps, 96/day.
- MPC: real solver, 12-h horizon, 15-min replanning, falls back to baseline if unloaded.
- Weather: Open-Meteo (no API key), 2 days past + 5-day forecast; real cloud drives solar via MARL-trained math; provider hook in engine; fallback clearly labeled; saved runs need no schema change.
- Preview sandbox may block external network ("Failed to fetch") — expected fallback in preview only.
- **Paper constraints**: numbers extracted by running the real engine headlessly (like existing verification script); timestamped with weather source label; nothing fabricated; real academic references in IEEE citation style; limitations + future work section.
- Prior in-app paper-page plan superseded; generic-journal option superseded by IEEE choice.

## Open questions & assumptions

- Persistence save/load round-trip not yet smoke-tested (typecheck only).
- Future auth/user-scoped data undecided.
- Model registry untested beyond one upload; Open-Meteo real-data path not visually confirmed outside sandbox.
- Sun logo styling details unconfirmed.
- **Known bug (fix pending)**: 24-h Baseline vs MARL comparison spawns internal simulation lacking the active model ("MARL" numbers come from heuristic, auto-saved). Fix: pass active model to internal sims; update wording; re-run comparison.
- **Paper author name/affiliation**: deferred by user ("leave it for now") — use placeholder in title block.
- Headless sim run + figure generation + PDF/Word download flow still to be built and verified.