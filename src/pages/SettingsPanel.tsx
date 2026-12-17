import { Settings as SettingsIcon, RotateCcw, Download, FileText, FileJson, Battery, Sun, DollarSign, Zap, Award, History, Trash2, Upload, Plus, Building, ChevronDown, ChevronUp, Calendar, Activity, MapPin, Search, Loader2 } from 'lucide-react';
import { useState, useEffect, useMemo, Fragment } from 'react';
import type { SimulationConfig, BuildingConfig, BuildingType } from '@/types';
import type { SimulationEngine } from '@/simulation/engine';
import { BUILDING_DEFAULTS, BUILDING_TYPES, DEFAULT_CONFIG, generateDefaultSchedule } from '@/simulation/config';
import { showToast } from '@/components/Toast';
import { deleteRun, listComparisons, type SavedRun, type SavedComparison } from '@/lib/persistence';
import { buildHistoryCSV, buildRunJSON, downloadFile } from '@/lib/export';
import { geocodeCity, type WeatherLocation } from '@/simulation/realWeather';
import { DemandCurveEditor } from '@/components/DemandCurveEditor';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';

export function SettingsPanel({
  engine,
  config,
  onUpdateConfig,
  savedRuns,
  onRefreshSavedRuns,
  onLoadRunConfig,
  weatherLocation,
  onWeatherLocationChange,
  weatherIsReal,
}: {
  engine: SimulationEngine;
  config: SimulationConfig;
  onUpdateConfig: (partial: Partial<SimulationConfig>) => void;
  savedRuns: SavedRun[];
  onRefreshSavedRuns: () => void;
  onLoadRunConfig: (config: SimulationConfig) => void;
  weatherLocation: WeatherLocation;
  onWeatherLocationChange: (loc: WeatherLocation) => void;
  weatherIsReal: boolean;
}) {
  const [local, setLocal] = useState<SimulationConfig>({ ...config });
  const [comparisons, setComparisons] = useState<SavedComparison[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [expandedBuilding, setExpandedBuilding] = useState<string | null>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [locationResults, setLocationResults] = useState<WeatherLocation[]>([]);
  const [locationSearching, setLocationSearching] = useState(false);

  useEffect(() => {
    if (showSaved) listComparisons(20).then(setComparisons);
  }, [showSaved, savedRuns.length]);

  const update = (path: string, value: number | string) => {
    const updated = { ...local };
    if (path.includes('.')) {
      const [k1, k2] = path.split('.');
      (updated as any)[k1][k2] = parseFloat(value as string);
    } else {
      (updated as any)[path] = parseFloat(value as string);
    }
    setLocal(updated);
    onUpdateConfig(updated);
  };

  const handleSearchLocation = async () => {
    const q = locationQuery.trim();
    if (!q) return;
    setLocationSearching(true);
    setLocationResults([]);
    try {
      const results = await geocodeCity(q);
      setLocationResults(results);
      if (results.length === 0) showToast(`No matches for "${q}"`, 'warning');
    } catch {
      showToast('Location search failed. Check your connection.', 'error');
    } finally {
      setLocationSearching(false);
    }
  };

  const handlePickLocation = (loc: WeatherLocation) => {
    onWeatherLocationChange(loc);
    setLocationResults([]);
    setLocationQuery('');
    showToast(`Weather location set to ${loc.name}`, 'success');
  };

  const resetDefaults = () => {
    setLocal({ ...DEFAULT_CONFIG });
    onUpdateConfig(DEFAULT_CONFIG);
    showToast('Settings reset to defaults', 'info');
  };

  const handleExportCSV = () => {
    const csv = buildHistoryCSV(engine);
    if (!csv) {
      showToast('No simulation data to export. Run the simulation first.', 'warning');
      return;
    }
    downloadFile(csv, `marl_energy_simulation_${Date.now()}.csv`, 'text/csv');
    showToast('CSV exported successfully', 'success');
  };

  const handleExportJSON = () => {
    if (engine.history.length === 0) {
      showToast('No simulation data to export. Run the simulation first.', 'warning');
      return;
    }
    downloadFile(buildRunJSON(engine, config), `marl_energy_run_${Date.now()}.json`, 'application/json');
    showToast('JSON export downloaded', 'success');
  };

  const handleExportReport = () => {
    const history = engine.history;
    if (history.length === 0) {
      showToast('No data for report. Run the simulation first.', 'warning');
      return;
    }
    const metrics = engine.computeMetrics();
    const report = generateReport(metrics, config, history.length);
    downloadFile(report, `marl_simulation_report_${Date.now()}.txt`, 'text/plain');
    showToast('Report downloaded', 'success');
  };

  const handleDeleteRun = async (id: string) => {
    const ok = await deleteRun(id);
    if (ok) {
      showToast('Run deleted', 'info');
      onRefreshSavedRuns();
    } else {
      showToast('Could not delete run', 'error');
    }
  };

  const handleLoadRun = (run: SavedRun) => {
    if (!run.config) {
      showToast('This run has no stored configuration', 'warning');
      return;
    }
    setLocal({ ...run.config });
    onLoadRunConfig(run.config);
    showToast(`Loaded configuration from "${run.label}"`, 'success');
  };

  const updateBuildings = (buildings: BuildingConfig[]) => {
    const updated = { ...local, buildings, numBuildings: buildings.length };
    setLocal(updated);
    onUpdateConfig(updated);
  };

  const updateBuilding = (id: string, patch: Partial<BuildingConfig>) => {
    updateBuildings(local.buildings.map((building) => (
      building.id === id ? { ...building, ...patch } : building
    )));
  };

  const addBuilding = (type: BuildingType) => {
    const defaults = BUILDING_DEFAULTS;
    if (local.buildings.length >= 20) {
      showToast('Maximum of 20 buildings reached', 'warning');
      return;
    }
    const nextIndex = local.buildings.length;
    const next = defaults[type];
    updateBuildings([
      ...local.buildings,
      {
        id: `BLD-${String(nextIndex + 1).padStart(2, '0')}`,
        name: next.name,
        type,
        solarCapacity: next.solarCapacity,
        batteryCapacity: next.batteryCapacity,
        agentLabel: `Agent ${String.fromCharCode(65 + nextIndex)}`,
      },
    ]);
    showToast(`${next.name} added`, 'success');
  };

  const removeBuilding = (id: string) => {
    if (local.buildings.length <= 1) {
      showToast('At least one building is required', 'warning');
      return;
    }
    const remaining = local.buildings.filter((building) => building.id !== id).map((building, index) => ({
      ...building,
      id: `BLD-${String(index + 1).padStart(2, '0')}`,
      agentLabel: `Agent ${String.fromCharCode(65 + index)}`,
    }));
    updateBuildings(remaining);
  };

  const setBuildingCount = (count: number) => {
    const current = local.buildings.length;
    if (count === current) return;
    if (engine.history.length > 0) {
      showToast('Building count changed. Reset the simulation to apply the new campus layout.', 'warning');
    }
    if (count < current) {
      updateBuildings(local.buildings.slice(0, count));
      return;
    }
    const types = BUILDING_TYPES;
    const added = [...local.buildings];
    while (added.length < count) {
      const index = added.length;
      const type = types[index % types.length];
      const { name, solarCapacity, batteryCapacity } = BUILDING_DEFAULTS[type];
      added.push({ id: `BLD-${String(index + 1).padStart(2, '0')}`, name, type, solarCapacity, batteryCapacity, agentLabel: `Agent ${String.fromCharCode(65 + index)}` });
    }
    updateBuildings(added);
  };

  // Cluster demand comparison chart data
  const clusterChartData = useMemo(() => {
    return Array.from({ length: 24 }, (_, h) => {
      const point: Record<string, number | string> = { hour: `${String(h).padStart(2, '0')}:00` };
      for (const b of local.buildings) {
        const schedule = b.demand?.customSchedule && b.demand.customSchedule.length === 24
          ? b.demand.customSchedule
          : generateDefaultSchedule(b.type);
        const intensity = b.demand?.intensityMultiplier ?? 1;
        point[b.name] = parseFloat((schedule[h] * intensity).toFixed(1));
      }
      return point;
    });
  }, [local.buildings]);

  // Diversity score: measures how spread out the peak hours are
  const diversityScore = useMemo(() => {
    if (local.buildings.length <= 1) return 100;
    const peakHours = local.buildings.map((b) => {
      const schedule = b.demand?.customSchedule && b.demand.customSchedule.length === 24
        ? b.demand.customSchedule
        : generateDefaultSchedule(b.type);
      return schedule.indexOf(Math.max(...schedule));
    });
    const range = 24;
    let totalDistance = 0;
    let pairs = 0;
    for (let i = 0; i < peakHours.length; i++) {
      for (let j = i + 1; j < peakHours.length; j++) {
        const diff = Math.abs(peakHours[i] - peakHours[j]);
        totalDistance += Math.min(diff, range - diff);
        pairs++;
      }
    }
    const avgDistance = pairs > 0 ? totalDistance / pairs : 0;
    // Max possible avg distance for 24h is 12
    return Math.round((avgDistance / 6) * 100);
  }, [local.buildings]);

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SettingsIcon className="w-5 h-5 text-violet-300" />
          <h2 className="text-lg font-semibold text-white/90">Simulation Configuration</h2>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCSV} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.1] text-white/80 text-sm hover:bg-white/[0.08] transition-all"><Download className="w-4 h-4" />CSV</button>
          <button onClick={handleExportJSON} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.1] text-white/80 text-sm hover:bg-white/[0.08] transition-all"><FileJson className="w-4 h-4" />JSON</button>
          <button onClick={handleExportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.1] text-white/80 text-sm hover:bg-white/[0.08] transition-all"><FileText className="w-4 h-4" />Report</button>
          <button onClick={resetDefaults} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm hover:bg-amber-500/20 transition-all"><RotateCcw className="w-4 h-4" />Reset</button>
        </div>
      </div>

      {/* Saved Runs & Comparisons */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-violet-300" />
            <h3 className="text-sm font-medium text-white/90">Saved Runs & Comparisons</h3>
            <span className="text-xs text-white/45">({savedRuns.length} runs)</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowSaved((s) => !s)} className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.1] text-white/80 text-xs hover:bg-white/[0.08] transition-all">{showSaved ? 'Hide' : 'Show'}</button>
            <button onClick={onRefreshSavedRuns} className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.1] text-white/80 text-xs hover:bg-white/[0.08] transition-all">Refresh</button>
          </div>
        </div>
        {showSaved && (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-white/45 mb-2">Runs are saved automatically when a 24h demo completes or a comparison finishes.</p>
              {savedRuns.length === 0 ? (
                <p className="text-sm text-white/45 italic py-4 text-center">No saved runs yet. Complete a demo run from the dashboard to save one.</p>
              ) : (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {savedRuns.map((run) => (
                    <div key={run.id} className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] border border-white/[0.08] px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-sm text-white/90 truncate">{run.label}</p>
                        <p className="text-xs text-white/45">
                          <span className={run.mode === 'mpc' ? 'text-violet-300' : run.mode === 'marl' ? 'text-violet-200' : 'text-white/55'}>{run.mode.toUpperCase()}</span>
                          {' · '}${typeof run.metrics?.totalCost === 'number' ? run.metrics.totalCost.toFixed(2) : '—'}
                          {' · '}{typeof run.metrics?.peakGridDemand === 'number' ? `${run.metrics.peakGridDemand.toFixed(1)} kW peak` : ''}
                          {' · '}{new Date(run.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button onClick={() => handleLoadRun(run)} title="Load this run's configuration" className="p-1.5 rounded-md bg-white/[0.06] border border-white/[0.1] text-white/55 hover:text-violet-200 hover:border-violet-500/40 transition-all"><Upload className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDeleteRun(run.id)} title="Delete this run" className="p-1.5 rounded-md bg-white/[0.06] border border-white/[0.1] text-white/55 hover:text-red-400 hover:border-red-500/40 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs text-white/45 mb-2">Saved three-way comparisons (Baseline vs MARL vs MPC)</p>
              {comparisons.length === 0 ? (
                <p className="text-sm text-white/45 italic py-2 text-center">No saved comparisons yet. Run the Baseline vs MARL page to save one.</p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {comparisons.map((cmp) => {
                    const candidates = [{ k: 'baseline', v: cmp.baseline?.totalCost }, { k: 'marl', v: cmp.marl?.totalCost }, { k: 'mpc', v: cmp.mpc?.totalCost }].filter((x) => typeof x.v === 'number') as { k: string; v: number }[];
                    candidates.sort((a, b) => a.v - b.v);
                    const best = candidates[0];
                    return (
                      <div key={cmp.id} className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] border border-white/[0.08] px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm text-white/90 truncate">{cmp.label}</p>
                          <p className="text-xs text-white/45">Baseline ${cmp.baseline?.totalCost?.toFixed(2) ?? '—'}{' · MARL '}{cmp.marl?.totalCost?.toFixed(2) ?? '—'}{' · MPC '}{cmp.mpc?.totalCost?.toFixed(2) ?? '—'}{best ? <span className="text-violet-400"> · best: {best.k}</span> : null}{' · '}{new Date(cmp.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Weather Location */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-medium text-white/90">Real Weather Location</h3>
          <span className={`text-xs px-2 py-0.5 rounded-full border ${
            weatherIsReal
              ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
              : 'bg-amber-500/10 border-amber-400/25 text-amber-300'
          }`}>
            {weatherIsReal ? 'Real data · Open-Meteo' : 'Simulated fallback'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm text-white/80">
            {weatherLocation.name}
            {weatherLocation.admin1 ? `, ${weatherLocation.admin1}` : ''}
            {weatherLocation.country ? <span className="text-white/45"> · {weatherLocation.country}</span> : null}
          </div>
          <div className="flex items-center gap-2">
            <input
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearchLocation(); }}
              placeholder="Search a city…"
              className="w-44 bg-white/[0.05] border border-white/[0.1] rounded-lg px-3 py-1.5 text-sm text-white/85 placeholder:text-white/35 focus:outline-none focus:border-violet-400/60"
            />
            <button
              onClick={handleSearchLocation}
              disabled={locationSearching || !locationQuery.trim()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/15 border border-violet-400/30 text-violet-200 text-sm hover:bg-violet-500/25 transition-all disabled:opacity-40"
            >
              {locationSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Find
            </button>
          </div>
        </div>
        {locationResults.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {locationResults.map((loc, i) => (
              <button
                key={`${loc.latitude}-${loc.longitude}-${i}`}
                onClick={() => handlePickLocation(loc)}
                className="w-full text-left flex items-center gap-2 rounded-lg bg-white/[0.04] border border-white/[0.08] px-3 py-2 text-sm text-white/80 hover:bg-white/[0.07] hover:border-violet-400/30 transition-all"
              >
                <MapPin className="w-3.5 h-3.5 text-white/45 shrink-0" />
                <span>{loc.name}{loc.admin1 ? `, ${loc.admin1}` : ''}</span>
                {loc.country ? <span className="text-white/45"> · {loc.country}</span> : null}
              </button>
            ))}
          </div>
        )}
        <p className="text-xs text-white/45 mt-3">
          Weather for this location (real cloud cover and temperature from Open-Meteo) drives solar generation,
          the weather page and MPC forecasts. Falls back to simulated weather when offline.
        </p>
      </div>

      {/* Battery Settings */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Battery className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-medium text-white/90">Battery Parameters</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SliderField label="Battery Efficiency" value={local.batteryEfficiency} min={0.5} max={1} step={0.01} onChange={(v) => update('batteryEfficiency', v)} format={(v) => `${(v * 100).toFixed(0)}%`} />
          <SliderField label="Min SOC" value={local.batteryMinSocPercent} min={0} max={50} step={5} onChange={(v) => update('batteryMinSocPercent', v)} format={(v) => `${v}%`} />
          <SliderField label="Max SOC" value={local.batteryMaxSocPercent} min={50} max={100} step={5} onChange={(v) => update('batteryMaxSocPercent', v)} format={(v) => `${v}%`} />
        </div>
      </div>

      {/* Grid & Pricing */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <DollarSign className="w-4 h-4 text-violet-300" />
          <h3 className="text-sm font-medium text-white/90">Grid Electricity Pricing (Time-of-Use)</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SliderField label="Off-Peak Price" value={local.gridPriceOffPeak} min={0.01} max={0.3} step={0.01} onChange={(v) => update('gridPriceOffPeak', v)} format={(v) => `$${v.toFixed(2)}/kWh`} />
          <SliderField label="Normal Price" value={local.gridPriceNormal} min={0.05} max={0.5} step={0.01} onChange={(v) => update('gridPriceNormal', v)} format={(v) => `$${v.toFixed(2)}/kWh`} />
          <SliderField label="Peak Price" value={local.gridPricePeak} min={0.1} max={1.0} step={0.01} onChange={(v) => update('gridPricePeak', v)} format={(v) => `$${v.toFixed(2)}/kWh`} />
        </div>
      </div>

      {/* Solar & Demand */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sun className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-medium text-white/90">Solar & Demand Variability</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SliderField label="Solar Variability (Weather)" value={local.solarVariability} min={0} max={0.5} step={0.05} onChange={(v) => update('solarVariability', v)} format={(v) => `${(v * 100).toFixed(0)}%`} />
          <SliderField label="Demand Variability" value={local.demandVariability} min={0} max={0.5} step={0.05} onChange={(v) => update('demandVariability', v)} format={(v) => `${v}%`} />
          <SliderField label="Energy Sharing Limit" value={local.energySharingLimit} min={0} max={30} step={1} onChange={(v) => update('energySharingLimit', v)} format={(v) => `${v} kW`} />
        </div>
        {/* Weekend simulation toggle */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-pink-300" />
            <div>
              <span className="text-xs text-white/80">Weekend simulation</span>
              <p className="text-[10px] text-white/45 mt-0.5">When enabled, simulated Saturdays and Sundays use each building's weekend demand schedule.</p>
            </div>
          </div>
          <button
            onClick={() => {
              const updated = { ...local, enableWeekendSimulation: !local.enableWeekendSimulation };
              setLocal(updated);
              onUpdateConfig(updated);
            }}
            className={`relative w-11 h-6 rounded-full transition-all ${local.enableWeekendSimulation ? 'bg-pink-500/40' : 'bg-white/[0.08]'}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white/90 transition-all ${local.enableWeekendSimulation ? 'left-5' : 'left-0.5'}`} />
          </button>
        </div>
      </div>

      {/* Emissions */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-red-400" />
          <h3 className="text-sm font-medium text-white/90">CO₂ Emission Factor</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SliderField label="Grid Emission Factor" value={local.gridEmissionFactor} min={0.1} max={1.0} step={0.01} onChange={(v) => update('gridEmissionFactor', v)} format={(v) => `${v.toFixed(2)} kg CO₂/kWh`} />
          <SliderField label="Time Step (minutes)" value={local.timeStepMinutes} min={5} max={60} step={5} onChange={(v) => update('timeStepMinutes', v)} format={(v) => `${v} min`} />
        </div>
        <p className="text-xs text-white/45 mt-3">Estimated emissions based on configurable grid emission factor. Not a measured real-world value.</p>
      </div>

      {/* Reward Weights */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-4 h-4 text-pink-300" />
          <h3 className="text-sm font-medium text-white/90">Reward Function Weights</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SliderField label="Solar Utilization" value={local.rewardWeights.solarUtilization} min={0} max={3} step={0.1} onChange={(v) => update('rewardWeights.solarUtilization', v)} format={(v) => v.toFixed(1)} />
          <SliderField label="Energy Sharing" value={local.rewardWeights.energySharing} min={0} max={3} step={0.1} onChange={(v) => update('rewardWeights.energySharing', v)} format={(v) => v.toFixed(1)} />
          <SliderField label="Grid Import Cost" value={local.rewardWeights.gridImportCost} min={0} max={5} step={0.1} onChange={(v) => update('rewardWeights.gridImportCost', v)} format={(v) => v.toFixed(1)} />
          <SliderField label="Solar Curtailment" value={local.rewardWeights.solarCurtailment} min={0} max={3} step={0.1} onChange={(v) => update('rewardWeights.solarCurtailment', v)} format={(v) => v.toFixed(1)} />
          <SliderField label="Battery Degradation" value={local.rewardWeights.batteryDegradation} min={0} max={2} step={0.05} onChange={(v) => update('rewardWeights.batteryDegradation', v)} format={(v) => v.toFixed(2)} />
          <SliderField label="Peak Demand" value={local.rewardWeights.peakDemand} min={0} max={3} step={0.1} onChange={(v) => update('rewardWeights.peakDemand', v)} format={(v) => v.toFixed(1)} />
          <SliderField label="Unmet Demand" value={local.rewardWeights.unmetDemand} min={0} max={10} step={0.5} onChange={(v) => update('rewardWeights.unmetDemand', v)} format={(v) => v.toFixed(1)} />
        </div>
      </div>

      {/* Building Configuration */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-4 h-4 text-violet-300" />
            <h3 className="text-sm font-medium text-white/90">Building Configuration</h3>
            <span className="text-xs text-white/45">({local.buildings.length} buildings)</span>
          </div>
          <AddBuildingMenu onAdd={addBuilding} />
        </div>
        <div className="mb-5 rounded-lg border border-violet-500/20 bg-violet-500/5 p-3">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-white/80">Number of Buildings</label>
            <span className="text-sm font-semibold text-violet-200">{local.buildings.length}</span>
          </div>
          <input type="range" min="1" max="20" step="1" value={local.buildings.length} onChange={(event) => setBuildingCount(Number(event.target.value))} className="w-full accent-violet-400" />
          <p className="text-[10px] text-white/45 mt-2">Use the slider for quick changes, or edit individual buildings below. Click a building row to expand its demand schedule editor and advanced settings.</p>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-violet-500/10 pt-3">
            <div><p className="text-[10px] text-white/45">Solar capacity</p><p className="text-sm font-mono text-amber-300">{local.buildings.reduce((sum, b) => sum + b.solarCapacity, 0).toFixed(0)} kW</p></div>
            <div><p className="text-[10px] text-white/45">Battery capacity</p><p className="text-sm font-mono text-blue-300">{local.buildings.reduce((sum, b) => sum + b.batteryCapacity, 0).toFixed(0)} kWh</p></div>
            <div><p className="text-[10px] text-white/45">Active agents</p><p className="text-sm font-mono text-violet-200">{local.buildings.length}</p></div>
          </div>
        </div>

        {/* Building table with expandable rows */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/[0.1]">
              <th className="text-left py-2 px-3 text-xs text-white/45">ID</th>
              <th className="text-left py-2 px-3 text-xs text-white/45">Name</th>
              <th className="text-left py-2 px-3 text-xs text-white/45">Type</th>
              <th className="text-right py-2 px-3 text-xs text-white/45">Solar (kW)</th>
              <th className="text-right py-2 px-3 text-xs text-white/45">Battery (kWh)</th>
              <th className="text-left py-2 px-3 text-xs text-white/45">Agent</th>
              <th />
            </tr></thead>
            <tbody>
              {local.buildings.map((building) => (
                <Fragment key={building.id}>
                  <tr className="border-b border-white/[0.04] cursor-pointer hover:bg-white/[0.03]" onClick={() => setExpandedBuilding(expandedBuilding === building.id ? null : building.id)}>
                    <td className="py-2 px-3 text-white/80 font-mono text-xs flex items-center gap-1.5">
                      {expandedBuilding === building.id ? <ChevronUp className="w-3 h-3 text-violet-300" /> : <ChevronDown className="w-3 h-3 text-white/30" />}
                      {building.id}
                    </td>
                    <td className="py-2 px-3"><input value={building.name} onChange={(e) => updateBuilding(building.id, { name: e.target.value })} className="w-28 bg-transparent text-white/80 border-b border-transparent focus:border-violet-400 focus:outline-none" /></td>
                    <td className="py-2 px-3"><select value={building.type} onChange={(e) => updateBuilding(building.id, { type: e.target.value as BuildingType })} className="bg-white/[0.05] text-white/80 text-xs rounded px-2 py-1">{BUILDING_TYPES.map((type) => <option key={type}>{type}</option>)}</select></td>
                    <td className="py-2 px-3 text-right"><input type="number" min="0" value={building.solarCapacity} onChange={(e) => updateBuilding(building.id, { solarCapacity: Number(e.target.value) })} className="w-16 bg-transparent text-right text-amber-300" /></td>
                    <td className="py-2 px-3 text-right"><input type="number" min="0" value={building.batteryCapacity} onChange={(e) => updateBuilding(building.id, { batteryCapacity: Number(e.target.value) })} className="w-16 bg-transparent text-right text-blue-300" /></td>
                    <td className="py-2 px-3 text-violet-200 text-xs">{building.agentLabel}</td>
                    <td className="py-2 px-3"><button onClick={(e) => { e.stopPropagation(); removeBuilding(building.id); }} disabled={local.buildings.length <= 1} className="p-1 text-white/45 hover:text-red-400 disabled:opacity-30"><Trash2 className="w-3.5 h-3.5" /></button></td>
                  </tr>
                  {expandedBuilding === building.id && (
                    <tr>
                      <td colSpan={7} className="py-0 px-3">
                        {/* Demand Curve Editor */}
                        <DemandCurveEditor
                          building={building}
                          onChange={(patch) => updateBuilding(building.id, patch)}
                        />
                        {/* Advanced Battery & Solar Settings */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 rounded-xl border border-white/[0.1] bg-black/50 p-4">
                          <div>
                            <div className="flex items-center gap-2 mb-3">
                              <Battery className="w-4 h-4 text-blue-400" />
                              <span className="text-xs font-medium text-white/90">Battery Tuning</span>
                            </div>
                            <div className="space-y-3">
                              <MiniSlider
                                label="Max Charge Rate"
                                value={building.battery?.maxChargeRate ?? 20}
                                min={1} max={50} step={1}
                                onChange={(v) => updateBuilding(building.id, { battery: { ...building.battery, maxChargeRate: v } })}
                                format={(v) => `${v} kW`}
                              />
                              <MiniSlider
                                label="Max Discharge Rate"
                                value={building.battery?.maxDischargeRate ?? 20}
                                min={1} max={50} step={1}
                                onChange={(v) => updateBuilding(building.id, { battery: { ...building.battery, maxDischargeRate: v } })}
                                format={(v) => `${v} kW`}
                              />
                              <MiniSlider
                                label="Initial Charge Level"
                                value={building.battery?.initialSocPercent ?? 20}
                                min={0} max={100} step={5}
                                onChange={(v) => updateBuilding(building.id, { battery: { ...building.battery, initialSocPercent: v } })}
                                format={(v) => `${v}%`}
                              />
                              <MiniSlider
                                label="Battery Efficiency Override"
                                value={building.battery?.efficiency ?? local.batteryEfficiency}
                                min={0.5} max={1} step={0.01}
                                onChange={(v) => updateBuilding(building.id, { battery: { ...building.battery, efficiency: v } })}
                                format={(v) => `${(v * 100).toFixed(0)}%`}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-3">
                              <Sun className="w-4 h-4 text-amber-400" />
                              <span className="text-xs font-medium text-white/90">Solar Orientation</span>
                            </div>
                            <div className="space-y-3">
                              <MiniSlider
                                label="Panel Orientation Shift"
                                value={building.solar?.orientationShift ?? 0}
                                min={-3} max={3} step={0.5}
                                onChange={(v) => updateBuilding(building.id, { solar: { orientationShift: v, degradationFactor: building.solar?.degradationFactor ?? 1 } })}
                                format={(v) => v === 0 ? 'South (default)' : v < 0 ? `${v}h (east)` : `+${v}h (west)`}
                              />
                              <MiniSlider
                                label="Panel Degradation"
                                value={building.solar?.degradationFactor ?? 1}
                                min={0.5} max={1} step={0.05}
                                onChange={(v) => updateBuilding(building.id, { solar: { orientationShift: building.solar?.orientationShift ?? 0, degradationFactor: v } })}
                                format={(v) => `${(v * 100).toFixed(0)}%`}
                              />
                            </div>
                            <div className="mt-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/15">
                              <p className="text-[10px] text-white/45 leading-relaxed">
                                <span className="text-amber-300">Orientation shift</span> moves the solar peak earlier (east-facing) or later (west-facing).
                                <span className="text-amber-300"> Degradation</span> simulates panel aging — older panels produce less power.
                              </p>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cluster Demand Comparison Chart */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-violet-300" />
            <h3 className="text-sm font-medium text-white/90">Cluster Demand Comparison</h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-white/45">Diversity Score</span>
            <div className={`text-sm font-bold px-3 py-1 rounded-full ${
              diversityScore >= 70 ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
              : diversityScore >= 40 ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'bg-red-500/15 text-red-300 border border-red-500/30'
            }`}>
              {diversityScore}/100
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={clusterChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#111827" />
            <XAxis dataKey="hour" tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.45)' }} interval={2} />
            <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.45)' }} label={{ value: 'kW', angle: -90, position: 'insideLeft', style: { fill: 'rgba(255,255,255,0.45)', fontSize: 10 } }} />
            <Tooltip contentStyle={{ background: '#080c16', border: '1px solid rgba(167,139,250,0.25)', borderRadius: '8px', fontSize: '12px' }} labelStyle={{ color: 'rgba(255,255,255,0.55)' }} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            {local.buildings.map((b, i) => {
              const colors = ['#c4b5fd', '#fbbf24', '#f0abfc', '#a78bfa', '#f87171', '#60a5fa', '#fb923c', '#e879f9', '#94a3b8', '#facc15', '#818cf8', '#f9a8d4'];
              return (
                <Line key={b.id} type="monotone" dataKey={b.name} stroke={colors[i % colors.length]} strokeWidth={2} dot={false} />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
        <p className="text-xs text-white/45 mt-3">
          {diversityScore >= 70
            ? 'Well-spread demand peaks — buildings consume power at different times, reducing grid stress.'
            : diversityScore >= 40
            ? 'Moderate diversity — some buildings peak simultaneously. Consider shifting loads to spread peaks.'
            : 'Low diversity — most buildings peak at the same time, causing high grid demand spikes.'}
        </p>
      </div>
    </div>
  );
}

function SliderField({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format: (v: number) => string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5"><label className="text-xs text-white/55">{label}</label><span className="text-xs text-violet-200 font-mono">{format(value)}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full h-1.5 bg-white/[0.05] rounded-full appearance-none cursor-pointer accent-violet-400" />
    </div>
  );
}

function MiniSlider({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format: (v: number) => string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1"><label className="text-[11px] text-white/55">{label}</label><span className="text-[11px] text-violet-200 font-mono">{format(value)}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full h-1.5 bg-white/[0.05] rounded-full appearance-none cursor-pointer accent-violet-400" />
    </div>
  );
}

function AddBuildingMenu({ onAdd }: { onAdd: (type: BuildingType) => void }) {
  const [open, setOpen] = useState(false);
  const types = BUILDING_TYPES;
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-sm text-violet-200 hover:bg-violet-500/20"><Plus className="w-4 h-4" />Add Building</button>
      {open && <div className="absolute right-0 top-full z-20 mt-2 w-52 rounded-lg border border-white/[0.08] bg-black/60 p-2 shadow-xl">{types.map((type) => <button key={type} onClick={() => { onAdd(type); setOpen(false); }} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs text-white/80 hover:bg-white/[0.05] hover:text-violet-200"><Building className="w-3.5 h-3.5" />{type}</button>)}</div>}
    </div>
  );
}

function generateReport(metrics: ReturnType<SimulationEngine['computeMetrics']>, config: SimulationConfig, steps: number): string {
  const date = new Date().toISOString();
  return `MARL ENERGY SIMULATION REPORT
============================
Generated: ${date}

PROJECT: Multi-Agent Reinforcement Learning for Coordinated Energy
         Management in Solar-Powered Building Clusters

STATUS: Simulation / Research Prototype
SDG 7: Affordable and Clean Energy

CONFIGURATION
--------------
Mode: ${config.mode}
Time Step: ${config.timeStepMinutes} minutes
Battery Efficiency: ${(config.batteryEfficiency * 100).toFixed(0)}%
Battery SOC Range: ${config.batteryMinSocPercent}% - ${config.batteryMaxSocPercent}%
Grid Prices: Off-Peak $${config.gridPriceOffPeak}/kWh, Normal $${config.gridPriceNormal}/kWh, Peak $${config.gridPricePeak}/kWh
Solar Variability: ${(config.solarVariability * 100).toFixed(0)}%
Demand Variability: ${(config.demandVariability * 100).toFixed(0)}%
Energy Sharing Limit: ${config.energySharingLimit} kW
Grid Emission Factor: ${config.gridEmissionFactor} kg CO2/kWh
Export Credit: 50% of the active grid price
Weekend Simulation: ${config.enableWeekendSimulation ? 'Enabled' : 'Disabled'}

BUILDINGS (${config.buildings.length})
----------
${config.buildings.map((b: BuildingConfig) => {
  const demandInfo = b.demand?.customSchedule ? ` [Custom schedule, intensity: ${b.demand.intensityMultiplier}x${b.demand.hasWeekendProfile ? ', weekend profile' : ''}]` : '';
  const solarInfo = b.solar ? ` [Orientation: ${b.solar.orientationShift ?? 0}h, Degradation: ${((b.solar.degradationFactor ?? 1) * 100).toFixed(0)}%]` : '';
  const batteryInfo = b.battery?.maxChargeRate ? ` [Charge: ${b.battery.maxChargeRate}kW, Discharge: ${b.battery.maxDischargeRate}kW, Init: ${b.battery.initialSocPercent ?? 20}%]` : '';
  return `${b.id} ${b.name} (${b.type}) — Solar: ${b.solarCapacity}kW, Battery: ${b.batteryCapacity}kWh, ${b.agentLabel}${demandInfo}${solarInfo}${batteryInfo}`;
}).join('\n')}

SIMULATION RESULTS (${steps} steps)
-------------------
Total Grid Import:      ${metrics.totalGridImport.toFixed(2)} kWh
Total Grid Export:      ${metrics.totalGridExport.toFixed(2)} kWh
Total Solar Generated:  ${metrics.totalSolarGenerated.toFixed(2)} kWh
Total Solar Utilized:    ${metrics.totalSolarUtilized.toFixed(2)} kWh
Total Solar Curtailed:   ${metrics.totalSolarCurtailed.toFixed(2)} kWh
Total Energy Shared:    ${metrics.totalEnergyShared.toFixed(2)} kWh
Total Energy Cost:       $${metrics.totalCost.toFixed(2)}
Peak Grid Demand:       ${metrics.peakGridDemand.toFixed(2)} kW
Avg Battery SOC:        ${metrics.avgBatterySoc.toFixed(1)}%
Solar Utilization:      ${metrics.solarUtilization.toFixed(1)}%
Renewable Share:        ${metrics.renewableShare.toFixed(1)}%
Total CO2 Emissions:     ${metrics.totalCO2.toFixed(2)} kg
Total Reward:           ${metrics.totalReward.toFixed(2)}
Unmet Demand:           ${metrics.unmetDemand.toFixed(2)} kWh

NOTE: All metrics are calculated from the simulation engine.
No real-world claims are made. The MARL policy uses a trained
model when one is active, otherwise the cooperative heuristic.

REWARD WEIGHTS
--------------
Solar Utilization:  ${config.rewardWeights.solarUtilization}
Energy Sharing:     ${config.rewardWeights.energySharing}
Grid Import Cost:   ${config.rewardWeights.gridImportCost}
Solar Curtailment:  ${config.rewardWeights.solarCurtailment}
Battery Degradation:${config.rewardWeights.batteryDegradation}
Peak Demand:        ${config.rewardWeights.peakDemand}
Unmet Demand:       ${config.rewardWeights.unmetDemand}
`;
}
