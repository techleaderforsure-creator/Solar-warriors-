import { ArrowRight, BatteryCharging, Minus, Plus, ShieldAlert, Zap } from 'lucide-react';
import { formatCurrency, formatNumber } from '../engine/formatters';
import { APPLIANCE_CATALOG } from '../engine/solarCatalog';
import {
  BackupInput,
  BackupRequirementResult,
  HouseholdInput,
} from '../types/solar';

interface BackupAdvisorSectionProps {
  household: HouseholdInput;
  backupInput: BackupInput;
  backupResult: BackupRequirementResult;
  onUpdateBackupInput: (next: BackupInput) => void;
  onGoRecommendations: () => void;
}

export function BackupAdvisorSection({
  household,
  backupInput,
  backupResult,
  onUpdateBackupInput,
  onGoRecommendations,
}: BackupAdvisorSectionProps) {
  const updateAppliance = (
    id: string,
    patch: Partial<{ selected: boolean; quantity: number; wattsOverride?: number; name?: string }>
  ) => {
    onUpdateBackupInput({
      ...backupInput,
      appliances: backupInput.appliances.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Appliance Checklist & Outage Parameters */}
        <section className="lg:col-span-7 glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Power-Cut Backup Advisor
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Select essential appliances, adjust wattage or quantities, and set outage duration.
              </p>
            </div>
            <BatteryCharging className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
          </div>

          {/* Outage Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#081024] border border-white/10">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="ba-outage-hours" className="font-medium text-slate-300">
                  Target Backup Duration
                </label>
                <span className="font-mono text-amber-300 tabular-nums">
                  {backupInput.outageHoursPerDay} hrs
                </span>
              </div>
              <input
                id="ba-outage-hours"
                type="range"
                min="1"
                max="24"
                step="1"
                value={backupInput.outageHoursPerDay}
                onChange={(e) =>
                  onUpdateBackupInput({
                    ...backupInput,
                    outageHoursPerDay: Number(e.target.value),
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="ba-simultaneity" className="font-medium text-slate-300">
                  Concurrent Usage Factor
                </label>
                <span className="font-mono text-sky-300 tabular-nums">
                  {Math.round(backupInput.simultaneityFactor * 100)}%
                </span>
              </div>
              <input
                id="ba-simultaneity"
                type="range"
                min="0.5"
                max="1.0"
                step="0.05"
                value={backupInput.simultaneityFactor}
                onChange={(e) =>
                  onUpdateBackupInput({
                    ...backupInput,
                    simultaneityFactor: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-400"
              />
            </div>
          </div>

          {/* Appliance List */}
          <div className="space-y-2.5">
            {APPLIANCE_CATALOG.map((def) => {
              const sel = backupInput.appliances.find((a) => a.id === def.id) ?? {
                id: def.id,
                selected: false,
                quantity: 1,
                dutyCycle: def.defaultDutyCycle,
              };
              const unitWatts = sel.wattsOverride ?? def.watts;

              return (
                <div
                  key={def.id}
                  className={`rounded-xl border p-3 transition-colors flex flex-wrap items-center justify-between gap-3 ${
                    sel.selected
                      ? 'bg-[#0b1631] border-sky-400/35'
                      : 'bg-[#070d1d] border-white/10 opacity-80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-[200px] flex-1">
                    <input
                      id={`app-check-${def.id}`}
                      type="checkbox"
                      checked={sel.selected}
                      onChange={(e) =>
                        updateAppliance(def.id, { selected: e.target.checked })
                      }
                      className="w-4 h-4 accent-amber-400 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      {def.id === 'other_essential' ? (
                        <input
                          type="text"
                          aria-label="Custom appliance name"
                          value={sel.name ?? def.name}
                          onChange={(e) => updateAppliance(def.id, { name: e.target.value })}
                          className="w-full bg-transparent text-xs sm:text-sm font-medium text-white border-b border-white/15 focus:border-amber-400 focus:outline-none pb-0.5"
                        />
                      ) : (
                        <label
                          htmlFor={`app-check-${def.id}`}
                          className="text-xs sm:text-sm font-medium text-white cursor-pointer block"
                        >
                          {def.name}
                        </label>
                      )}
                      <span className="text-[11px] text-slate-400">
                        Duty {Math.round(sel.dutyCycle * 100)}% · Surge {def.surgeMultiplier}×
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-1">
                      <label htmlFor={`app-watts-${def.id}`} className="sr-only">
                        {def.name} wattage in watts
                      </label>
                      <input
                        id={`app-watts-${def.id}`}
                        type="number"
                        min="5"
                        max="5000"
                        value={unitWatts}
                        onChange={(e) =>
                          updateAppliance(def.id, {
                            wattsOverride: Math.max(5, Number(e.target.value) || def.watts),
                          })
                        }
                        className="w-16 h-8 px-2 text-xs font-mono bg-[#060b18] border border-white/15 rounded-lg text-white text-right tabular-nums"
                      />
                      <span className="text-[11px] text-slate-400">W</span>
                    </div>

                    <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#060b18]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${def.name}`}
                        onClick={() =>
                          updateAppliance(def.id, {
                            quantity: Math.max(1, sel.quantity - 1),
                          })
                        }
                        className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center text-xs font-mono text-white tabular-nums">
                        {sel.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${def.name}`}
                        onClick={() =>
                          updateAppliance(def.id, {
                            quantity: Math.min(20, sel.quantity + 1),
                            selected: true,
                          })
                        }
                        className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Backup Capacity & Grid-Tied Warning */}
        <div className="lg:col-span-5 space-y-5">
          <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-white">
                Backup Sizing Estimate
              </h3>
              <Zap className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#070d1f] border border-white/10 p-3.5">
                <p className="text-[11px] text-slate-400">Total Connected Load</p>
                <p className="font-mono text-lg font-bold text-white mt-1 tabular-nums">
                  {formatNumber(backupResult.connectedLoadW)} W
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  Running: {formatNumber(backupResult.runningLoadW)} W
                </p>
              </div>

              <div className="rounded-xl bg-[#070d1f] border border-white/10 p-3.5">
                <p className="text-[11px] text-slate-400">Required Outage Energy</p>
                <p className="font-mono text-lg font-bold text-sky-300 mt-1 tabular-nums">
                  {backupResult.dailyOutageEnergyKwh.toFixed(2)} kWh
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  ({formatNumber(backupResult.requiredEnergyWh)} Wh)
                </p>
              </div>

              <div className="rounded-xl bg-[#070d1f] border border-emerald-400/25 p-3.5 col-span-2">
                <p className="text-[11px] text-emerald-300">Suggested LFP Battery Range</p>
                <p className="font-mono text-xl font-bold text-white mt-1 tabular-nums">
                  {backupResult.batteryRangeMinKwh.toFixed(1)} –{' '}
                  {backupResult.batteryRangeMaxKwh.toFixed(1)} kWh
                </p>
                <p className="text-xs text-slate-300 mt-1 tabular-nums">
                  Modular recommendation: <strong>{backupResult.recommendedBatteryKwh.toFixed(1)} kWh</strong>{' '}
                  (~{backupResult.estimatedRuntimeHours} hrs runtime · Est.{' '}
                  {formatCurrency(backupResult.estimatedBatteryCost, household.currency)})
                </p>
              </div>

              <div className="rounded-xl bg-[#070d1f] border border-white/10 p-3.5 col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-slate-400">Hybrid Inverter Capacity</p>
                    <p className="font-mono text-lg font-bold text-amber-300 mt-0.5 tabular-nums">
                      {backupResult.recommendedInverterKw.toFixed(1)} kW
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">Peak Motor Surge</p>
                    <p className="font-mono text-sm font-semibold text-white mt-0.5 tabular-nums">
                      {formatNumber(backupResult.peakSurgeW)} W
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoRecommendations}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>View Personalized Recommendations</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </section>

          {/* Grid-Tied vs Hybrid Backup Honesty Box */}
          <div className="glass-panel rounded-2xl p-5 border border-amber-400/30 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
                <p className="font-semibold text-white">
                  Grid-Tied Solar Only vs. Hybrid Backup During Power Cuts
                </p>
                <p>
                  <strong>Ordinary grid-tied solar-only systems shut off automatically during a power cut</strong>{' '}
                  (anti-islanding safety protection) even in bright midday sun.
                </p>
                <p>
                  To keep lights, Wi-Fi, fans, and refrigeration running through blackouts, you need
                  a <strong>hybrid inverter + battery storage</strong> wired to a dedicated critical
                  loads sub-panel. Always verify final breaker sizing with a licensed electrical
                  engineer.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
