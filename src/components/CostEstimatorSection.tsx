import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../engine/formatters';
import { calculateCostAndSavings } from '../engine/solarCalculator';
import {
  BackupRequirementResult,
  CostSavingsResult,
  HouseholdInput,
  SolarPotentialResult,
} from '../types/solar';
import { CostTrajectoryChart } from './Charts';

interface CostEstimatorSectionProps {
  household: HouseholdInput;
  solar: SolarPotentialResult;
  backup: BackupRequirementResult;
  onUpdateHousehold: (patch: Partial<HouseholdInput>) => void;
  onGoBackupAdvisor: () => void;
}

export function CostEstimatorSection({
  household,
  solar,
  backup,
  onUpdateHousehold,
  onGoBackupAdvisor,
}: CostEstimatorSectionProps) {
  const [includeBattery, setIncludeBattery] = useState(false);
  const [showUncertainties, setShowUncertainties] = useState(true);

  const batteryKwh = backup.recommendedBatteryKwh > 0 ? backup.recommendedBatteryKwh : 5.0;
  const batteryAdderCost = includeBattery ? batteryKwh * household.batteryCostPerKwh : 0;

  const financials: CostSavingsResult = calculateCostAndSavings(household, solar, {
    extraBatteryCost: batteryAdderCost,
    hasBattery: includeBattery,
    recommendedBatteryKwh: batteryKwh,
  });

  const billReductionPct =
    household.monthlyBill > 0
      ? Math.min(100, Math.round((financials.year1MonthlySavings / household.monthlyBill) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Financial Parameters Controls */}
        <section className="lg:col-span-4 glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Cost &amp; Financial Assumptions
              </h2>
              <p className="text-xs text-slate-400">
                Adjust subsidy, battery inclusion, and tariff parameters.
              </p>
            </div>
            <Calculator className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
          </div>

          <div className="space-y-3.5 text-xs">
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#081024] border border-white/10 cursor-pointer">
              <div>
                <span className="font-semibold text-white block">
                  Include Battery Storage ({batteryKwh.toFixed(1)} kWh)
                </span>
                <span className="text-slate-400">
                  Adds {formatCurrency(batteryKwh * household.batteryCostPerKwh, household.currency)}{' '}
                  gross hardware cost
                </span>
              </div>
              <input
                type="checkbox"
                checked={includeBattery}
                onChange={(e) => setIncludeBattery(e.target.checked)}
                className="w-4 h-4 accent-amber-400"
              />
            </label>

            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="ce-subsidy" className="text-slate-300 font-medium">
                  Applicable Subsidy / Tax Credit
                </label>
                <span className="font-mono text-amber-300 tabular-nums">
                  {household.subsidyPercent}%
                </span>
              </div>
              <input
                id="ce-subsidy"
                type="range"
                min="0"
                max="60"
                step="1"
                value={household.subsidyPercent}
                onChange={(e) => onUpdateHousehold({ subsidyPercent: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <label htmlFor="ce-install-kw" className="block text-slate-300 font-medium mb-1">
                Turnkey Cost per kW ({household.currency})
              </label>
              <input
                id="ce-install-kw"
                type="number"
                min="100"
                step="any"
                value={household.installCostPerKw}
                onChange={(e) =>
                  onUpdateHousehold({
                    installCostPerKw: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-9 px-3 font-mono bg-[#081024] border border-white/15 rounded-lg text-white focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ce-escalation" className="block text-slate-300 font-medium mb-1">
                  Tariff Inflation (%/yr)
                </label>
                <input
                  id="ce-escalation"
                  type="number"
                  min="0"
                  max="15"
                  step="0.5"
                  value={household.annualTariffEscalationPct}
                  onChange={(e) =>
                    onUpdateHousehold({
                      annualTariffEscalationPct: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-9 px-3 font-mono bg-[#081024] border border-white/15 rounded-lg text-white focus:border-amber-400 focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="ce-maintenance" className="block text-slate-300 font-medium mb-1">
                  Annual O&amp;M ({household.currency})
                </label>
                <input
                  id="ce-maintenance"
                  type="number"
                  min="0"
                  step="any"
                  value={household.annualMaintenanceCost}
                  onChange={(e) =>
                    onUpdateHousehold({
                      annualMaintenanceCost: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-9 px-3 font-mono bg-[#081024] border border-white/15 rounded-lg text-white focus:border-amber-400 focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
              <span className="text-slate-300">Net Metering Export Credits</span>
              <input
                type="checkbox"
                checked={household.netMeteringEnabled}
                onChange={(e) => onUpdateHousehold({ netMeteringEnabled: e.target.checked })}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-slate-300">Include Year-12 Battery Replacement</span>
              <input
                type="checkbox"
                checked={household.includeBatteryReplacementYear12}
                onChange={(e) =>
                  onUpdateHousehold({ includeBatteryReplacementYear12: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-400"
              />
            </label>
          </div>
        </section>

        {/* Financial Output & 3-Way Trajectory */}
        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {[
              {
                label: 'Net Upfront Cost',
                value: formatCurrency(financials.netInstallCost, household.currency),
                sub: `Subsidy: -${formatCurrency(financials.subsidyAmount, household.currency)}`,
              },
              {
                label: 'Est. Bill Reduction',
                value: `${billReductionPct}%`,
                sub: `New bill ~${formatCurrency(
                  financials.estimatedNewMonthlyBill,
                  household.currency
                )}/mo`,
              },
              {
                label: 'Year-1 Savings',
                value: formatCurrency(financials.year1AnnualSavings, household.currency),
                sub: `${formatCurrency(financials.year1MonthlySavings, household.currency)}/mo avg`,
              },
              {
                label: 'Simple Payback',
                value:
                  financials.simplePaybackYears !== null
                    ? `${financials.simplePaybackYears.toFixed(1)} yrs`
                    : '>25 yrs',
                sub: `25-yr ROI: ${financials.roiPercent25Year}%`,
              },
            ].map((item) => (
              <div key={item.label} className="glass-panel rounded-2xl p-4">
                <p className="text-[11px] text-slate-400">{item.label}</p>
                <p className="font-mono text-lg sm:text-xl font-bold text-white mt-1 tabular-nums">
                  {item.value}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">{item.sub}</p>
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Simulated 25-Year Cumulative Spend Comparison
                </h3>
                <p className="text-xs text-slate-400">
                  Without Solar vs. Rooftop Solar Only vs. Solar + {batteryKwh.toFixed(1)} kWh
                  Battery Backup
                </p>
              </div>
              <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-400/25 px-2 py-1 rounded">
                Illustrative Cashflow
              </span>
            </div>
            <CostTrajectoryChart
              series={financials.cashflowSeries}
              currency={household.currency}
            />
          </div>

          {/* System Size Tiers Comparison Table */}
          <div className="glass-panel rounded-2xl p-5 sm:p-6 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  System Capacity Tiers Comparison
                </h3>
                <p className="text-xs text-slate-400">
                  Max usable roof capacity: {solar.roofMaxKw.toFixed(2)} kW ({solar.maxPanelsByRoof}{' '}
                  panels)
                </p>
              </div>
              <button
                type="button"
                onClick={onGoBackupAdvisor}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-200 bg-sky-500/15 border border-sky-400/30 rounded-lg hover:bg-sky-500/25 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Size Outage Backup</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <table className="w-full text-left text-xs border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Capacity Tier</th>
                  <th className="py-2.5 px-3 font-medium">Roof Fit</th>
                  <th className="py-2.5 px-3 font-medium">Net Install Cost</th>
                  <th className="py-2.5 px-3 font-medium">Annual Gen.</th>
                  <th className="py-2.5 px-3 font-medium">Year-1 Savings</th>
                  <th className="py-2.5 pl-3 font-medium">Payback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 tabular-nums">
                {financials.sizeTiers.map((tier) => (
                  <tr key={tier.label} className="text-slate-200">
                    <td className="py-3 pr-3 font-semibold text-white">{tier.label}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                          tier.fitsOnRoof
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-400/25'
                        }`}
                      >
                        {tier.fitsOnRoof ? 'Fits roof' : 'Exceeds roof'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {formatCurrency(tier.netCost, household.currency)}
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {formatNumber(tier.annualGenerationKwh)} kWh
                    </td>
                    <td className="py-3 px-3 font-mono text-emerald-300">
                      {formatCurrency(tier.annualSavings, household.currency)}
                    </td>
                    <td className="py-3 pl-3 font-mono">
                      {tier.paybackYears !== null ? `${tier.paybackYears.toFixed(1)} yrs` : '>25 yrs'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Excluded Costs & Uncertainties */}
          <div className="glass-panel rounded-2xl p-4 border border-amber-400/25">
            <button
              type="button"
              onClick={() => setShowUncertainties((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              aria-expanded={showUncertainties}
            >
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Excluded Costs, Assumptions &amp; Uncertainties (Estimates Not Guaranteed)</span>
              </span>
              {showUncertainties ? (
                <ChevronUp className="w-4 h-4 text-slate-400" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" aria-hidden="true" />
              )}
            </button>
            {showUncertainties && (
              <ul className="mt-3 space-y-1.5 text-xs text-slate-300 list-disc pl-5 leading-relaxed">
                <li>
                  Figures are illustrative planning estimates only and do not constitute a binding
                  installer quote or guaranteed financial savings.
                </li>
                <li>
                  Excluded site-specific costs may include structural roof waterproofing, tall
                  elevated pergolas, main service-panel upgrades, utility net-meter fees, and loan
                  interest.
                </li>
                <li>
                  Actual payback depends on DISCOM/utility export tariff revisions, monsoon cloud
                  variability, and daytime household load timing.
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
