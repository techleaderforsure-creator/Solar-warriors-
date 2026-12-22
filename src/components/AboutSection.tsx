import { Cpu, Database, Lock, Sparkles, Telescope } from 'lucide-react';
import { formatCurrency } from '../engine/formatters';
import { ENGINEERING_ASSUMPTIONS, LOCATION_PRESETS } from '../engine/solarCatalog';

export function AboutSection() {
  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-white">
          About Solar Sync &amp; Transparent Modeling
        </h2>
        <p className="text-sm text-slate-300 mt-1.5 max-w-3xl leading-relaxed">
          Solar Sync is a residential rooftop solar and outage-backup decision tool built around
          transparent engineering formulas, clearly labeled illustrative reference presets, and
          optional server-side AI advisory briefs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-300">
            <Cpu className="w-4 h-4" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Implemented Prototype Capabilities
            </h3>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 list-disc pl-4 leading-relaxed">
            <li>
              <strong>Roof-Constrained Solar Sizing:</strong> Models 410W mono-PERC modules with a
              78% usable roof factor, shading derates, roof-type structural factors, and tilt
              orientation multipliers.
            </li>
            <li>
              <strong>25-Year Financial Cashflow Engine:</strong> Evaluates upfront capex, optional
              subsidy, battery adders, tariff inflation, panel degradation, annual O&amp;M, and
              3-way electricity spend comparison.
            </li>
            <li>
              <strong>Appliance-Level Backup Sizing:</strong> Computes connected load, running load,
              starting motor surge (kW), outage energy (Wh/kWh), and LFP battery capacity ranges.
            </li>
            <li>
              <strong>AI Engineering Advisory Brief:</strong> Synthesizes your computed metrics via
              a server-side Gemini endpoint without inventing hidden subsidies.
            </li>
          </ul>
        </section>

        <section className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-300">
            <Database className="w-4 h-4" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Documented Engineering Constants
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
            {[
              ['Module Rating', `${ENGINEERING_ASSUMPTIONS.panelWattageW} W (${ENGINEERING_ASSUMPTIONS.panelAreaSqFt} sq ft)`],
              ['Usable Roof Factor', `${Math.round(ENGINEERING_ASSUMPTIONS.roofUsableFactor * 100)}%`],
              ['Base Perf. Ratio', `${Math.round(ENGINEERING_ASSUMPTIONS.baseSystemPerformanceRatio * 100)}%`],
              ['LFP Usable DoD', `${Math.round(ENGINEERING_ASSUMPTIONS.batteryDepthOfDischarge * 100)}%`],
              ['Round-Trip Efficiency', `${Math.round(ENGINEERING_ASSUMPTIONS.batteryRoundTripEfficiency * 100)}%`],
              ['Inverter Headroom', `${ENGINEERING_ASSUMPTIONS.inverterHeadroomFactor}× continuous`],
              ['Self-Cons. (Grid-Only)', `${Math.round(ENGINEERING_ASSUMPTIONS.baseSelfConsumptionWithGridOnly * 100)}%`],
              ['Self-Cons. (Hybrid)', `${Math.round(ENGINEERING_ASSUMPTIONS.baseSelfConsumptionWithBattery * 100)}%`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-[#081024] border border-white/10 p-2.5">
                <span className="text-slate-400 block text-[11px]">{k}</span>
                <span className="font-mono font-semibold text-white">{v}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Regional Reference Presets Table */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 overflow-x-auto">
        <h3 className="font-display text-base font-semibold text-white mb-1">
          Regional Reference Presets (Illustrative Averages)
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          These baseline figures are representative planning averages—not live weather telemetry or
          utility tariff guarantees.
        </p>
        <table className="w-full text-left text-xs border-collapse min-w-[560px]">
          <thead>
            <tr className="border-b border-white/10 text-slate-400">
              <th className="py-2 pr-3 font-medium">Region</th>
              <th className="py-2 px-3 font-medium">Peak Sun Hrs</th>
              <th className="py-2 px-3 font-medium">Ref. Tariff</th>
              <th className="py-2 px-3 font-medium">Ref. Install / kW</th>
              <th className="py-2 px-3 font-medium">Ref. Battery / kWh</th>
              <th className="py-2 pl-3 font-medium">Grid CO₂ Factor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 text-slate-200 tabular-nums">
            {LOCATION_PRESETS.map((loc) => (
              <tr key={loc.id}>
                <td className="py-2.5 pr-3 font-medium text-white">
                  {loc.name}, {loc.regionLabel}
                </td>
                <td className="py-2.5 px-3 font-mono">{loc.peakSunHours.toFixed(1)} h/day</td>
                <td className="py-2.5 px-3 font-mono">
                  {loc.defaultTariffPerKwh.toFixed(2)} {loc.currency}
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {formatCurrency(loc.installCostPerKw, loc.currency)}
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {formatCurrency(loc.batteryCostPerKwh, loc.currency)}
                </td>
                <td className="py-2.5 pl-3 font-mono">{loc.gridCo2KgPerKwh} kg/kWh</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sky-300">
            <Telescope className="w-4 h-4" aria-hidden="true" />
            <h4 className="font-display text-sm font-semibold text-white">Planned Integrations</h4>
          </div>
          <p className="text-slate-300 leading-relaxed">
            Future versions can connect satellite LiDAR roof-shading telemetry, live local DISCOM
            time-of-use tariff feeds, and PDF electricity bill parsing.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-300">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <h4 className="font-display text-sm font-semibold text-white">Privacy Notice</h4>
          </div>
          <p className="text-slate-300 leading-relaxed">
            Household figures are stored locally in your browser&apos;s{' '}
            <code className="font-mono text-slate-200">localStorage</code> for session continuity.
            No personal contact information or accounts are required.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-300">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <h4 className="font-display text-sm font-semibold text-white">Server AI Setup</h4>
          </div>
          <p className="text-slate-300 leading-relaxed">
            AI advisory briefs run on the backend via{' '}
            <code className="font-mono text-slate-200">POST /api/solar-advice</code> using a
            server-side <code className="font-mono text-slate-200">GEMINI_API_KEY</code> secret.
          </p>
        </div>
      </div>
    </div>
  );
}
