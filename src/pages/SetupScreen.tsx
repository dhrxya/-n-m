import { Battery, Sun, DollarSign, Zap, Building2, Cpu, ArrowLeft, Play, CheckCircle2, Circle, CloudRain } from 'lucide-react';
import type { SimulationConfig } from '@/types';
import type { WeatherLocation } from '@/simulation/realWeather';
import type { LoadedMarlModel } from '@/agents/marlModel';
import { BuildingConfigEditor } from '@/components/BuildingConfigEditor';
import { WeatherLocationPicker } from '@/components/WeatherLocationPicker';
import { SliderField } from '@/components/SliderField';

type Mode = SimulationConfig['mode'];

const MODES: { id: Mode; title: string; description: string }[] = [
  { id: 'baseline', title: 'Baseline', description: 'Rule-based independent control — the reference strategy' },
  { id: 'marl', title: 'MARL', description: 'Trained multi-agent RL model (falls back to the cooperative heuristic when none is active)' },
  { id: 'mpc', title: 'MPC', description: 'Model predictive control — 12-hour lookahead optimization, no training needed' },
];

export function SetupScreen({
  config,
  onUpdateConfig,
  weatherLocation,
  onWeatherLocationChange,
  weatherIsReal,
  marlModel,
  onBack,
  onLaunch,
}: {
  config: SimulationConfig;
  onUpdateConfig: (partial: Partial<SimulationConfig>) => void;
  weatherLocation: WeatherLocation;
  onWeatherLocationChange: (loc: WeatherLocation) => void;
  weatherIsReal: boolean;
  marlModel: LoadedMarlModel | null;
  onBack: () => void;
  onLaunch: () => void;
}) {
  const patch = (partial: Partial<SimulationConfig>) => onUpdateConfig(partial);

  return (
    <main className="relative min-h-screen overflow-y-auto bg-black text-white">
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <div className="absolute -top-1/4 left-1/4 h-[700px] w-[700px] rounded-full bg-violet-600/[0.12] blur-[140px]" />
        <div className="absolute top-1/3 -right-1/4 h-[600px] w-[600px] rounded-full bg-blue-600/[0.09] blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 h-[500px] w-[500px] rounded-full bg-fuchsia-500/[0.08] blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-violet-200/70">EnergyHive research studio</p>
            <h1 className="text-2xl font-semibold tracking-tight">Configure your simulation</h1>
            <p className="mt-2 max-w-xl text-sm text-white/55">
              Everything is pre-filled with sensible defaults — adjust anything you like, or start right away.
              You can change all of this later in Settings.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/[0.04] px-4 py-2.5 text-sm text-white/75 transition-all hover:border-white/50 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              onClick={onLaunch}
              className="group flex items-center gap-2 rounded-xl border border-violet-200/40 bg-white/[0.11] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/[0.18] hover:shadow-[0_0_24px_rgba(139,92,246,0.22)]"
            >
              <Play className="h-4 w-4 fill-current" />
              Start simulation
            </button>
          </div>
        </div>

        {/* Campus */}
        <section className="glass-card p-5 mb-5">
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-4 h-4 text-violet-300" />
            <h2 className="text-sm font-semibold text-white/90">1 · Campus</h2>
          </div>
          <p className="text-xs text-white/45 mb-4">How many buildings are in the cluster and what each one has.</p>
          <BuildingConfigEditor
            buildings={config.buildings}
            onChange={(buildings) => patch({ buildings, numBuildings: buildings.length })}
          />
        </section>

        {/* Environment */}
        <section className="glass-card p-5 mb-5">
          <div className="flex items-center gap-2 mb-1">
            <CloudRain className="w-4 h-4 text-blue-300" />
            <h2 className="text-sm font-semibold text-white/90">2 · Environment</h2>
          </div>
          <p className="text-xs text-white/45 mb-4">Real weather location and the key physical parameters.</p>

          <div className="mb-5">
            <WeatherLocationPicker
              location={weatherLocation}
              onChange={onWeatherLocationChange}
              isReal={weatherIsReal}
            />
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SliderField label="Battery Efficiency" value={config.batteryEfficiency} min={0.5} max={1} step={0.01} onChange={(v) => patch({ batteryEfficiency: v })} format={(v) => `${(v * 100).toFixed(0)}%`} />
              <SliderField label="Min SOC" value={config.batteryMinSocPercent} min={0} max={50} step={5} onChange={(v) => patch({ batteryMinSocPercent: v })} format={(v) => `${v}%`} />
              <SliderField label="Max SOC" value={config.batteryMaxSocPercent} min={50} max={100} step={5} onChange={(v) => patch({ batteryMaxSocPercent: v })} format={(v) => `${v}%`} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SliderField label="Off-Peak Price" value={config.gridPriceOffPeak} min={0.01} max={0.3} step={0.01} onChange={(v) => patch({ gridPriceOffPeak: v })} format={(v) => `$${v.toFixed(2)}/kWh`} />
              <SliderField label="Normal Price" value={config.gridPriceNormal} min={0.05} max={0.5} step={0.01} onChange={(v) => patch({ gridPriceNormal: v })} format={(v) => `$${v.toFixed(2)}/kWh`} />
              <SliderField label="Peak Price" value={config.gridPricePeak} min={0.1} max={1.0} step={0.01} onChange={(v) => patch({ gridPricePeak: v })} format={(v) => `$${v.toFixed(2)}/kWh`} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SliderField label="Solar Variability (Weather)" value={config.solarVariability} min={0} max={0.5} step={0.05} onChange={(v) => patch({ solarVariability: v })} format={(v) => `${(v * 100).toFixed(0)}%`} />
              <SliderField label="Demand Variability" value={config.demandVariability} min={0} max={0.5} step={0.05} onChange={(v) => patch({ demandVariability: v })} format={(v) => `${v}%`} />
              <SliderField label="Energy Sharing Limit" value={config.energySharingLimit} min={0} max={30} step={1} onChange={(v) => patch({ energySharingLimit: v })} format={(v) => `${v} kW`} />
            </div>
          </div>
        </section>

        {/* Strategy */}
        <section className="glass-card p-5 mb-8">
          <div className="flex items-center gap-2 mb-1">
            <Cpu className="w-4 h-4 text-pink-300" />
            <h2 className="text-sm font-semibold text-white/90">3 · Strategy</h2>
          </div>
          <p className="text-xs text-white/45 mb-4">Which control strategy runs the buildings. You can switch anytime from the top bar.</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {MODES.map((mode) => {
              const active = config.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => patch({ mode: mode.id })}
                  className={`rounded-xl border p-4 text-left transition-all ${
                    active
                      ? 'border-violet-400/60 bg-violet-500/10 shadow-[0_0_20px_rgba(139,92,246,0.15)]'
                      : 'border-white/[0.1] bg-white/[0.03] hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {active ? <CheckCircle2 className="h-4 w-4 text-violet-300" /> : <Circle className="h-4 w-4 text-white/25" />}
                    <span className={`text-sm font-medium ${active ? 'text-white' : 'text-white/75'}`}>{mode.title}</span>
                  </div>
                  <p className="text-[11px] leading-4 text-white/45">{mode.description}</p>
                </button>
              );
            })}
          </div>
          <div className={`mt-4 flex items-center gap-2 rounded-lg border p-3 text-xs ${
            marlModel
              ? 'border-emerald-400/25 bg-emerald-500/5 text-emerald-300'
              : 'border-amber-400/25 bg-amber-500/5 text-amber-300'
          }`}>
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {marlModel
              ? 'Trained model active — MARL mode will use your uploaded trained multi-agent RL model.'
              : 'No trained model active — MARL mode will use the built-in cooperative heuristic.'}
          </div>
        </section>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-3 pb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm text-white/55 transition-colors hover:text-white/85"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </button>
          <button
            onClick={onLaunch}
            className="group flex items-center gap-2 rounded-xl border border-violet-200/40 bg-white/[0.11] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-white/[0.18] hover:shadow-[0_0_24px_rgba(139,92,246,0.22)]"
          >
            <Play className="h-4 w-4 fill-current" />
            Start simulation
          </button>
        </div>
      </div>
    </main>
  );
}
