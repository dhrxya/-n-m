import {
  BookOpen, Target, Lightbulb, Building2, Bot, Eye, Hand, Award,
  GitCompare, Database, Leaf, AlertTriangle, Sun, Zap, TrendingDown,
} from 'lucide-react';

export function Methodology() {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      {/* Header */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-3">
          <BookOpen className="w-6 h-6 text-violet-200" />
          <h2 className="text-xl font-semibold text-white/90">Methodology & About</h2>
        </div>
        <p className="text-sm text-white/55">
          Model Predictive Control with Multi-Agent Coordination for Energy Management in Solar-Powered Building Clusters
        </p>
      </div>

      {/* SDG 7 Section */}
      <div className="glass-card p-6 bg-gradient-to-br from-amber-500/5 to-violet-500/5 border-amber-500/20">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <Sun className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-amber-300">SDG 7: Affordable and Clean Energy</h3>
            <p className="text-xs text-white/45">United Nations Sustainable Development Goal</p>
          </div>
        </div>
        <p className="text-sm text-white/55 mb-3">
          This project supports the goals of SDG 7 by demonstrating how intelligent coordination of solar-powered
          buildings can improve renewable energy utilization, reduce dependence on conventional grid electricity,
          and lower energy costs.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            'Affordable energy — reduced electricity costs through optimized battery and sharing strategies',
            'Clean energy — maximized solar utilization and reduced grid dependency',
            'Renewable energy — intelligent management of solar PV generation across building clusters',
            'Energy efficiency — cooperative battery cycling and peak demand reduction',
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-white/80">
              <Leaf className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
              {item}
            </div>
          ))}
        </div>
      </div>

      {/* MPC Highlight Section */}
      <div className="glass-card p-6 bg-gradient-to-br from-violet-500/5 to-violet-500/5 border-violet-500/20">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0">
            <Zap className="w-6 h-6 text-violet-400" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-violet-300">Model Predictive Control (MPC)</h3>
            <p className="text-xs text-white/45 mb-3">Forecast-aware optimization — no training required</p>
            <p className="text-sm text-white/55 leading-relaxed">
              Instead of training a neural network over thousands of episodes, MPC solves a linear optimization problem
              every 15 minutes. It looks ahead 12 hours at forecasted solar generation, demand, and grid prices, chooses
              the lowest-cost plan for all buildings together within every physical limit, executes only the first step,
              then re-solves with updated measurements. Forecasts carry a small error of roughly 2 to 5 percent that grows
              with look-ahead time, so results reflect realistic uncertainty.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <div className="bg-white/[0.04] rounded-lg p-3 border border-white/[0.08]">
            <div className="text-xs text-violet-400 font-medium mb-1">No Training</div>
            <div className="text-[11px] text-white/45">Solves the plan directly from forecasts. No training time, no GPU needed.</div>
          </div>
          <div className="bg-white/[0.04] rounded-lg p-3 border border-white/[0.08]">
            <div className="text-xs text-violet-200 font-medium mb-1">12-Hour Lookahead</div>
            <div className="text-[11px] text-white/45">Plans battery charge, discharge, grid trading and energy sharing across the full 12-hour horizon.</div>
          </div>
          <div className="bg-white/[0.04] rounded-lg p-3 border border-white/[0.08]">
            <div className="text-xs text-amber-400 font-medium mb-1">Fully Explainable</div>
            <div className="text-[11px] text-white/45">Each planned step shows its reason, along with the forecast and grid price it was based on.</div>
          </div>
        </div>
      </div>

      {/* MPC vs RL Comparison */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-medium text-white/90 mb-4">Why MPC Over Trained Reinforcement Learning?</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.1]">
                <th className="text-left py-2 px-3 text-xs text-white/45 font-medium">Aspect</th>
                <th className="text-left py-2 px-3 text-xs text-violet-200 font-medium">Trained MARL</th>
                <th className="text-left py-2 px-3 text-xs text-violet-400 font-medium">MPC (This Project)</th>
              </tr>
            </thead>
            <tbody>
              {[
                { aspect: 'Lookahead', marl: 'Learns statistical patterns only', mpc: 'Sees actual 12-hour forecasts' },
                { aspect: 'Training Time', marl: '2-6 hours on GPU', mpc: 'None — computes in milliseconds' },
                { aspect: 'Optimality', marl: 'Approximates optimal over many episodes', mpc: 'Cost-optimal plan under forecast uncertainty' },
                { aspect: 'Adaptability', marl: 'Must retrain when conditions change', mpc: 'Instantly adapts, no retraining' },
                { aspect: 'Explainability', marl: 'Black box, hard to audit', mpc: 'Cost function and constraints fully visible' },
                { aspect: 'Constraint Safety', marl: 'Can violate limits, needs penalty tuning', mpc: 'Limits enforced in every plan' },
                { aspect: 'New Conditions', marl: 'Fails on unseen weather or pricing', mpc: 'Handles any forecast naturally' },
              ].map((row) => (
                <tr key={row.aspect} className="border-b border-white/[0.04]">
                  <td className="py-2 px-3 text-white/55 text-xs font-medium">{row.aspect}</td>
                  <td className="py-2 px-3 text-violet-200/70 text-xs">{row.marl}</td>
                  <td className="py-2 px-3 text-violet-300 text-xs">{row.mpc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section icon={Target} title="Problem" color="text-red-400">
          Solar generation and building electricity demand fluctuate independently throughout the day.
          Individual buildings often waste surplus solar energy or import unnecessary grid electricity because
          they cannot coordinate with neighboring buildings that have complementary energy profiles.
        </Section>

        <Section icon={Lightbulb} title="Proposed Solution" color="text-amber-400">
          Model Predictive Control (MPC) enables all building controllers to coordinate energy decisions using
          12-hour forecasts. At each 15-minute timestep, the optimizer plans the full horizon, executes the first
          action, and replans with fresh data — producing cost-optimal decisions under forecast uncertainty without any model training.
        </Section>

        <Section icon={Building2} title="Environment" color="text-violet-200">
          A simulated cluster of five solar-powered buildings: Office, Academic, Library, Hostel, and Laboratory.
          Each building has solar PV panels, battery storage, electricity demand, and a grid connection.
          All parameters are configurable simulation inputs.
        </Section>

        <Section icon={Bot} title="Agents" color="text-pink-300">
          One intelligent controller per building (Agents A–E). The MPC optimizer solves a cluster-wide optimization
          at each step, producing coordinated actions for all buildings simultaneously — including battery
          pre-charging, energy sharing, and grid interaction.
        </Section>

        <Section icon={Eye} title="State / Observation" color="text-blue-400">
          Each agent observes: current time, solar generation, demand, battery SOC, grid price, local surplus/deficit,
          cluster-wide renewable availability, and 12-hour forecasts of solar, demand, and pricing for all buildings.
        </Section>

        <Section icon={Hand} title="Actions" color="text-violet-400">
          Use solar for local demand, charge battery, discharge battery, import from grid, export to grid,
          share energy with another building. MPC also performs off-peak pre-charging — buying grid energy
          at low prices to prepare batteries for peak hours. All actions respect physical constraints.
        </Section>

        <Section icon={Award} title="Cost Function" color="text-violet-300">
          The MPC optimizer minimizes: grid import cost, solar curtailment, battery degradation, and unmet demand.
          It maximizes: solar utilization and useful energy sharing. All cost weights are configurable in the
          settings panel and map directly to the reward function used by the MARL heuristic.
        </Section>

        <Section icon={GitCompare} title="Evaluation" color="text-violet-200">
          Three-way comparison: independent baseline (no sharing), cooperative MARL heuristic (reactive sharing),
          and MPC (forecast-aware optimal). Metrics include grid consumption, solar utilization, energy cost,
          CO₂ emissions, and peak demand — all calculated from actual simulation results.
        </Section>
      </div>

      {/* Data Sources */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-5 h-5 text-violet-200" />
          <h3 className="text-sm font-medium text-white/90">Data Sources</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-xs font-medium text-violet-400 mb-2 uppercase tracking-wider">Public / Real-World Data (Patterns)</h4>
            <ul className="text-sm text-white/55 space-y-1.5">
              <li>• UCI ElectricityLoadDiagrams20112014 — load profile patterns</li>
              <li>• UCI Tamil Nadu Electricity Board — hourly consumption patterns</li>
              <li>• NREL solar resource data — irradiance curve patterns</li>
            </ul>
            <p className="text-xs text-white/45 mt-2">
              These public datasets provide realistic energy consumption and solar generation patterns that inform our simulation parameters.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-medium text-amber-400 mb-2 uppercase tracking-wider">Simulation-Generated Data</h4>
            <ul className="text-sm text-white/55 space-y-1.5">
              <li>• Building capacities and battery configurations</li>
              <li>• Building assignments and agent configurations</li>
              <li>• Energy-sharing network topology</li>
              <li>• Solar variability and demand variability parameters</li>
              <li>• Cost function weights and grid pricing</li>
            </ul>
            <p className="text-xs text-white/45 mt-2">
              The five buildings and their configurations are simulation parameters, not real-world buildings from public datasets.
            </p>
          </div>
        </div>
      </div>

      {/* Academic Honesty */}
      <div className="glass-card p-6 bg-amber-500/5 border-amber-500/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-amber-300 mb-2">Academic Honesty Statement</h3>
            <p className="text-sm text-white/55 leading-relaxed">
              This application is a <strong className="text-amber-300">simulation / research prototype</strong>.
              All performance metrics displayed are calculated from the simulation engine in real time.
              No claims about real-world energy savings are made unless the numbers are computed from the simulation.
              The MPC optimizer solves a cost-minimizing linear program from forecast data at each timestep —
              no training is simulated or claimed. The MARL heuristic policy is also available for comparison
              as a reactive cooperative baseline. The architecture supports replacing either policy with a
              trained MAPPO/PPO model or a real-world MPC solver without changing the simulation engine.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  color,
  children,
}: {
  icon: typeof Target;
  title: string;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-card glass-card-hover p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon className={`w-4 h-4 ${color}`} />
        <h3 className="text-sm font-medium text-white/90">{title}</h3>
      </div>
      <p className="text-sm text-white/55 leading-relaxed">{children}</p>
    </div>
  );
}
