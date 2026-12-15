import { useMemo } from 'react';
import { CloudRain, Sun, Cloud, Cloudy, Droplets, Zap, Thermometer, Wind, TrendingDown, AlertTriangle } from 'lucide-react';
import type { SimulationEngine } from '@/simulation/engine';
import type { WeatherState, WeatherCondition } from '@/types';
import { generateWeatherTimeline, getWeatherFromCloudCover } from '@/simulation/weather';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
  LineChart, Line,
} from 'recharts';

const WEATHER_ICONS: Record<WeatherCondition, typeof Sun> = {
  clear: Sun,
  partly_cloudy: Cloud,
  cloudy: Cloudy,
  rain: Droplets,
  storm: CloudRain,
};

const WEATHER_COLORS: Record<WeatherCondition, string> = {
  clear: 'text-amber-400',
  partly_cloudy: 'text-violet-200',
  cloudy: 'text-white/55',
  rain: 'text-blue-400',
  storm: 'text-pink-300',
};

interface WeatherImpactProps {
  engine: SimulationEngine;
  weather: WeatherState;
  cloudOverride: number | null;
  onCloudOverrideChange: (value: number | null) => void;
}

export function WeatherImpact({ engine, weather, cloudOverride, onCloudOverrideChange }: WeatherImpactProps) {
  const sliderCloudCover = cloudOverride ?? weather.cloudCover;

  const timeline = useMemo(() => {
    const fromHour = engine.currentHour || 8;
    const forecast = generateWeatherTimeline(fromHour, engine.config, 42 + (engine.dayCount - 1) * 7);
    if (cloudOverride === null) return forecast;
    return forecast.map((_, i) => getWeatherFromCloudCover(cloudOverride, (fromHour + i) % 24));
  }, [engine.currentHour, engine.config, engine.dayCount, weather, cloudOverride]);

  const chartData = useMemo(() => {
    return timeline.map((w, i) => ({
      hour: `+${i}h`,
      cloudCover: parseFloat((w.cloudCover * 100).toFixed(1)),
      solarImpact: parseFloat((w.solarImpact * 100).toFixed(1)),
      temperature: w.temperature,
    }));
  }, [timeline]);

  const currentIcon = WEATHER_ICONS[weather.condition] || Sun;
  const CurrentIcon = currentIcon;

  // Impact analysis: how much solar is lost due to current weather
  const solarImpactAnalysis = useMemo(() => {
    const totalCapacity = engine.config.buildings.reduce((s, b) => s + b.solarCapacity, 0);
    const clearSkySolar = totalCapacity * 0.85; // approximate peak
    const actualSolar = clearSkySolar * weather.solarImpact;
    const lostSolar = clearSkySolar - actualSolar;
    const lossPercent = ((1 - weather.solarImpact) * 100);
    return {
      clearSkySolar: parseFloat(clearSkySolar.toFixed(1)),
      actualSolar: parseFloat(actualSolar.toFixed(1)),
      lostSolar: parseFloat(lostSolar.toFixed(1)),
      lossPercent: parseFloat(lossPercent.toFixed(1)),
    };
  }, [weather, engine.config]);

  // Simulated weather scenario
  const simulatedWeather = useMemo(() => {
    return getWeatherFromCloudCover(sliderCloudCover, engine.currentHour || 8);
  }, [sliderCloudCover, engine.currentHour]);

  const SimIcon = WEATHER_ICONS[simulatedWeather.condition] || Sun;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Current weather */}
      <div className="glass-card p-6 bg-gradient-to-br from-white/[0.04] to-black/40">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center ${WEATHER_COLORS[weather.condition]}`}>
              <CurrentIcon className="w-8 h-8" />
            </div>
            <div>
              <div className="text-2xl font-semibold text-white">{weather.label}</div>
              <div className="flex items-center gap-4 mt-2 text-sm">
                <span className="flex items-center gap-1.5 text-white/55">
                  <Thermometer className="w-4 h-4 text-red-400" />
                  {weather.temperature}°C
                </span>
                <span className="flex items-center gap-1.5 text-white/55">
                  <Cloud className="w-4 h-4 text-white/45" />
                  {(weather.cloudCover * 100).toFixed(0)}% cloud
                </span>
                <span className="flex items-center gap-1.5 text-white/55">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Solar impact: {(weather.solarImpact * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/45 uppercase tracking-wider">Sim Time</div>
            <div className="text-sm font-mono text-white/80">Day {engine.dayCount} · {engine.history[engine.history.length - 1]?.timestamp || '00:00'}</div>
          </div>
        </div>
      </div>

      {/* Solar impact analysis */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4">
          <Sun className="w-5 h-5 text-amber-400 mb-2" />
          <div className="text-2xl font-bold text-amber-400">{solarImpactAnalysis.clearSkySolar} kW</div>
          <div className="text-xs text-white/45 mt-1">Clear Sky Potential</div>
        </div>
        <div className="glass-card p-4">
          <Zap className="w-5 h-5 text-violet-300 mb-2" />
          <div className="text-2xl font-bold text-violet-300">{solarImpactAnalysis.actualSolar} kW</div>
          <div className="text-xs text-white/45 mt-1">Actual Solar (Current Weather)</div>
        </div>
        <div className="glass-card p-4">
          <TrendingDown className="w-5 h-5 text-red-400 mb-2" />
          <div className="text-2xl font-bold text-red-400">{solarImpactAnalysis.lossPercent}%</div>
          <div className="text-xs text-white/45 mt-1">Solar Reduction ({solarImpactAnalysis.lostSolar} kW lost)</div>
        </div>
      </div>

      {/* 24h Weather Timeline */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-medium text-white/80 mb-4">24-Hour Weather Forecast Timeline</h3>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {timeline.map((w, i) => {
            const Icon = WEATHER_ICONS[w.condition] || Sun;
            return (
              <div
                key={i}
                className="shrink-0 w-20 bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.08] text-center"
              >
                <div className="text-[10px] text-white/45 mb-1">+{i}h</div>
                <Icon className={`w-6 h-6 mx-auto mb-1 ${WEATHER_COLORS[w.condition]}`} />
                <div className="text-[10px] text-white/55">{(w.cloudCover * 100).toFixed(0)}%</div>
                <div className="text-[10px] text-white/45">{w.temperature}°</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weather impact charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-5">
          <h3 className="text-sm font-medium text-white/80 mb-4">Cloud Cover & Solar Impact (24h)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="cloudGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.55)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.55)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="solarImpactGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#111827" />
              <XAxis dataKey="hour" tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.45)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.45)' }} />
              <Tooltip
                contentStyle={{ background: '#080c16', border: '1px solid rgba(167,139,250,0.25)', borderRadius: '8px', fontSize: '12px' }}
                labelStyle={{ color: 'rgba(255,255,255,0.55)' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area type="monotone" dataKey="cloudCover" stroke="rgba(255,255,255,0.55)" strokeWidth={2} fill="url(#cloudGrad)" name="Cloud Cover (%)" />
              <Area type="monotone" dataKey="solarImpact" stroke="#fbbf24" strokeWidth={2} fill="url(#solarImpactGrad)" name="Solar Impact (%)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-medium text-white/80 mb-4">Temperature Forecast</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#111827" />
              <XAxis dataKey="hour" tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.45)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.45)' }} unit="°C" />
              <Tooltip
                contentStyle={{ background: '#080c16', border: '1px solid rgba(167,139,250,0.25)', borderRadius: '8px', fontSize: '12px' }}
                labelStyle={{ color: 'rgba(255,255,255,0.55)' }}
              />
              <Line type="monotone" dataKey="temperature" stroke="#f87171" strokeWidth={2} dot={false} name="Temperature (°C)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive weather simulator */}
      <div className="glass-card p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-medium text-white/80">Interactive Weather Simulator</h3>
            <p className="text-xs text-white/45 mt-1">
              Drag to change the cloud cover. The live simulation uses this weather until you reset it.
            </p>
          </div>
          {cloudOverride !== null && (
            <button
              type="button"
              onClick={() => onCloudOverrideChange(null)}
              className="shrink-0 text-xs px-3 py-1.5 rounded-lg border border-violet-300/30 text-violet-200 hover:bg-violet-300/10 transition-colors"
            >
              Reset to real weather
            </button>
          )}
        </div>
        <div className="flex items-center gap-6">
          <div className={`w-20 h-20 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center ${WEATHER_COLORS[simulatedWeather.condition]}`}>
            <SimIcon className="w-10 h-10" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white/80">{simulatedWeather.label}</span>
              <span className="text-sm text-violet-200 font-mono">Solar: {(simulatedWeather.solarImpact * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0" max="1" step="0.05"
              value={sliderCloudCover}
              onChange={(e) => onCloudOverrideChange(parseFloat(e.target.value))}
              className="w-full h-2 bg-white/[0.05] rounded-full appearance-none cursor-pointer accent-violet-400"
            />
            <div className="flex justify-between text-[10px] text-white/45 mt-1">
              <span>Clear (0%)</span>
              <span>{(sliderCloudCover * 100).toFixed(0)}% cloud cover</span>
              <span>Storm (100%)</span>
            </div>
          </div>
        </div>
        <div className="mt-4 p-3 bg-white/[0.03] rounded-lg border border-white/[0.08]">
          <div className="text-xs text-white/55">
            {cloudOverride !== null && <span className="text-violet-200">Live simulation override active. </span>}
            <span className="text-white/45">Impact on cluster: </span>
            At {(sliderCloudCover * 100).toFixed(0)}% cloud cover, solar generation would be reduced by{' '}
            <span className="text-red-400">{((1 - simulatedWeather.solarImpact) * 100).toFixed(1)}%</span>.
            The MARL system would compensate by increasing battery discharge and grid imports,
            prioritizing energy sharing between buildings with remaining solar capacity.
          </div>
        </div>
      </div>

      {/* MARL adaptation note */}
      {weather.cloudCover > 0.4 && (
        <div className="glass-card p-4 bg-amber-500/5 border-amber-500/20 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-medium text-amber-300 mb-1">Weather Adaptation Active</div>
            <p className="text-xs text-white/55">
              Current cloud cover ({(weather.cloudCover * 100).toFixed(0)}%) is reducing solar generation.
              MARL agents are adjusting strategy: increased battery discharge during low-solar periods,
              prioritized energy sharing from buildings with better solar exposure, and strategic grid imports
              during off-peak pricing to preserve battery capacity.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
