import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Printer,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../engine/formatters';
import {
  calculateBackupRequirements,
  calculateCostAndSavings,
  calculateSolarPotential,
} from '../engine/solarCalculator';
import { getPresetById } from '../engine/solarCatalog';
import {
  AiAdvisoryBrief,
  BackupInput,
  BackupRequirementResult,
  CostSavingsResult,
  HouseholdInput,
  SolarPotentialResult,
  SystemOptionComparison,
} from '../types/solar';
import { LoadingSun } from './AnimatedCounter';

interface RecommendationsSectionProps {
  household: HouseholdInput;
  solar: SolarPotentialResult;
  financials: CostSavingsResult;
  backupInput: BackupInput;
  backupResult: BackupRequirementResult;
  options: SystemOptionComparison[];
  selectedOptionId: SystemOptionComparison['id'];
  onSelectOption: (id: SystemOptionComparison['id']) => void;
  aiBrief: AiAdvisoryBrief | null;
  onSetAiBrief: (brief: AiAdvisoryBrief | null) => void;
}

export function RecommendationsSection({
  household,
  solar,
  financials,
  backupInput,
  backupResult,
  options,
  selectedOptionId,
  onSelectOption,
  aiBrief,
  onSetAiBrief,
}: RecommendationsSectionProps) {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Scenario B editable controls (defaults to +35% consumption & longer outage)
  const [scenBKwh, setScenBKwh] = useState(() => Math.round(household.monthlyKwh * 1.35));
  const [scenBRoofSqFt, setScenBRoofSqFt] = useState(() => household.roofAreaSqFt);
  const [scenBOutageHrs, setScenBOutageHrs] = useState(() =>
    Math.min(24, backupInput.outageHoursPerDay + 4)
  );
  const [scenBSubsidyPct, setScenBSubsidyPct] = useState(() => household.subsidyPercent);

  const preset = getPresetById(household.locationId);

  const scenBHousehold: HouseholdInput = {
    ...household,
    monthlyKwh: Math.max(50, scenBKwh),
    monthlyBill: Math.round(Math.max(50, scenBKwh) * household.tariffPerKwh),
    roofAreaSqFt: Math.max(80, scenBRoofSqFt),
    subsidyPercent: scenBSubsidyPct,
  };
  const scenBBackupInput: BackupInput = {
    ...backupInput,
    outageHoursPerDay: Math.max(0, scenBOutageHrs),
  };

  const scenBSolar = calculateSolarPotential(scenBHousehold);
  const scenBBackup = calculateBackupRequirements(scenBHousehold, scenBBackupInput);
  const scenBFinancials = calculateCostAndSavings(scenBHousehold, scenBSolar, {
    extraBatteryCost: scenBBackup.estimatedBatteryCost,
    hasBattery: true,
    recommendedBatteryKwh: scenBBackup.recommendedBatteryKwh,
  });

  const scenAHybridFinancials = calculateCostAndSavings(household, solar, {
    extraBatteryCost: backupResult.estimatedBatteryCost,
    hasBattery: true,
    recommendedBatteryKwh: backupResult.recommendedBatteryKwh,
  });

  const handleGenerateBrief = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch('/api/solar-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          household: {
            locationName: household.customLocationName || preset.name,
            currency: household.currency,
            monthlyKwh: household.monthlyKwh,
            monthlyBill: household.monthlyBill,
            roofAreaSqFt: household.roofAreaSqFt,
            shadingLevel: household.shadingLevel,
            roofOrientation: household.roofOrientation,
          },
          solarPotential: {
            recommendedKw: solar.recommendedKw,
            roofMaxKw: solar.roofMaxKw,
            isRoofConstrained: solar.isRoofConstrained,
            annualGenerationKwh: solar.annualGenerationKwh,
            offsetPercent: solar.offsetPercent,
          },
          financials: {
            netInstallCost: financials.netInstallCost,
            annualBillSavings: financials.year1AnnualSavings,
            paybackYears: financials.simplePaybackYears,
            net25YearSavings: financials.net25YearSavings,
          },
          backup: {
            outageHoursPerDay: backupInput.outageHoursPerDay,
            selectedAppliancesSummary: backupResult.breakdown
              .map((b) => `${b.quantity}x ${b.name}`)
              .join(', '),
            runningLoadW: backupResult.runningLoadW,
            peakSurgeW: backupResult.peakSurgeW,
            recommendedBatteryKwh: backupResult.recommendedBatteryKwh,
            recommendedInverterKw: backupResult.recommendedInverterKw,
          },
          options,
          selectedOptionId,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setAiError(payload?.error || 'Could not generate AI engineering brief.');
        return;
      }
      onSetAiBrief(payload.advice as AiAdvisoryBrief);
    } catch {
      setAiError('Network error reaching the AI advisory endpoint. Please retry.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            Personalized System Recommendations
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Compare grid-tied, essential-backup hybrid, and extended resilience configurations
            with transparent ranges and limitations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-white/5 border border-white/15 rounded-xl hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Summary</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateBrief}
            disabled={aiLoading}
            className="no-print inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 rounded-xl hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 transition-all whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{aiBrief ? 'Refresh AI Advisory Brief' : 'Generate AI Advisory Brief'}</span>
          </button>
        </div>
      </div>

      {/* 3 System Options Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {options.map((opt) => {
          const isSelected = selectedOptionId === opt.id;
          return (
            <div
              key={opt.id}
              className={`glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-all ${
                isSelected
                  ? 'border-amber-400/60 shadow-[0_0_24px_rgba(251,191,36,0.14)]'
                  : 'border-white/10'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">{opt.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{opt.audienceLabel}</p>
                  </div>
                  {opt.recommendedBadge && (
                    <span className="text-[11px] font-mono font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                      Best Match
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-[#081024] border border-white/10 rounded-xl p-2.5">
                  {opt.criteriaSummary}
                </p>

                <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
                  <div className="rounded-lg bg-[#070d1f] p-2.5 border border-white/10">
                    <span className="text-slate-400 block">Solar + Storage</span>
                    <span className="font-mono font-semibold text-white">
                      {opt.solarKw.toFixed(2)} kW / {opt.batteryKwh.toFixed(1)} kWh
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#070d1f] p-2.5 border border-white/10">
                    <span className="text-slate-400 block">Est. Net Cost Range</span>
                    <span className="font-mono font-semibold text-amber-300">
                      {formatCurrency(opt.costRangeLow, household.currency)} –{' '}
                      {formatCurrency(opt.costRangeHigh, household.currency)}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#070d1f] p-2.5 border border-white/10">
                    <span className="text-slate-400 block">Est. Annual Savings</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {formatCurrency(opt.savingsRangeLow, household.currency)} –{' '}
                      {formatCurrency(opt.savingsRangeHigh, household.currency)}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#070d1f] p-2.5 border border-white/10">
                    <span className="text-slate-400 block">Payback / Backup</span>
                    <span className="font-mono font-semibold text-white">
                      {opt.paybackYears !== null ? `${opt.paybackYears.toFixed(1)}y` : '>25y'} ·{' '}
                      {opt.outageBackupHours > 0 ? `${opt.outageBackupHours}h` : '0h'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-emerald-300">Key Benefits</p>
                  {opt.benefits.map((b) => (
                    <p key={b} className="flex items-start gap-1.5 text-slate-300">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{b}</span>
                    </p>
                  ))}
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-amber-300">Limitations &amp; Trade-offs</p>
                  {opt.limitations.map((l) => (
                    <p key={l} className="flex items-start gap-1.5 text-slate-300">
                      <XCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{l}</span>
                    </p>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectOption(opt.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/5 text-white border border-white/15 hover:bg-white/10'
                }`}
              >
                {isSelected ? 'Selected Configuration' : 'Select This Configuration'}
              </button>
            </div>
          );
        })}
      </div>

      {/* AI Engineering Advisory Brief */}
      {(aiLoading || aiError || aiBrief) && (
        <section className="glass-panel rounded-2xl p-5 sm:p-6 border border-amber-400/30 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-white">
                AI Engineering Advisory Brief
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Grounded in your calculated metrics
            </span>
          </div>

          {aiLoading && <LoadingSun label="Analyzing roof constraints, tariffs, and surge loads..." />}

          {aiError && (
            <div className="rounded-xl bg-red-500/10 border border-red-400/30 p-3.5 text-xs text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{aiError}</span>
            </div>
          )}

          {aiBrief && !aiLoading && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="rounded-xl bg-[#081024] border border-white/10 p-4 space-y-2">
                <p className="font-semibold text-amber-300 text-xs uppercase tracking-wider font-mono">
                  Executive Summary
                </p>
                <p className="text-slate-200 leading-relaxed">{aiBrief.executiveSummary}</p>
                <p className="font-semibold text-emerald-300 text-xs uppercase tracking-wider font-mono pt-2">
                  Recommended Path
                </p>
                <p className="text-slate-200 leading-relaxed">{aiBrief.recommendedPath}</p>
              </div>

              <div className="rounded-xl bg-[#081024] border border-white/10 p-4 space-y-3">
                <div>
                  <p className="font-semibold text-rose-300 text-xs uppercase tracking-wider font-mono mb-1.5">
                    Key Risks &amp; Constraints
                  </p>
                  <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                    {aiBrief.keyRisksAndConstraints.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-sky-300 text-xs uppercase tracking-wider font-mono mb-1.5">
                    Optimization Actions
                  </p>
                  <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                    {aiBrief.optimizationActions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Interactive Scenario A vs Scenario B Comparison */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-sky-400" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Interactive Scenario Comparison (A vs. B)
              </h3>
              <p className="text-xs text-slate-400">
                Compare your current household baseline against a custom expansion or outage
                scenario.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Scenario B Controls */}
          <div className="lg:col-span-5 rounded-xl bg-[#081024] border border-white/10 p-4 space-y-3 text-xs">
            <p className="font-mono uppercase tracking-wider text-sky-300 font-semibold">
              Customize Scenario B Inputs
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="scen-b-kwh" className="block text-slate-300 mb-1">
                  Monthly Usage (kWh)
                </label>
                <input
                  id="scen-b-kwh"
                  type="number"
                  min="50"
                  value={scenBKwh}
                  onChange={(e) => setScenBKwh(Number(e.target.value) || 50)}
                  className="w-full h-9 px-2.5 font-mono bg-[#050915] border border-white/15 rounded-lg text-white tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="scen-b-roof" className="block text-slate-300 mb-1">
                  Roof Area (sq ft)
                </label>
                <input
                  id="scen-b-roof"
                  type="number"
                  min="80"
                  value={scenBRoofSqFt}
                  onChange={(e) => setScenBRoofSqFt(Number(e.target.value) || 80)}
                  className="w-full h-9 px-2.5 font-mono bg-[#050915] border border-white/15 rounded-lg text-white tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="scen-b-outage" className="block text-slate-300 mb-1">
                  Outage Duration (hrs)
                </label>
                <input
                  id="scen-b-outage"
                  type="number"
                  min="0"
                  max="24"
                  value={scenBOutageHrs}
                  onChange={(e) => setScenBOutageHrs(Number(e.target.value) || 0)}
                  className="w-full h-9 px-2.5 font-mono bg-[#050915] border border-white/15 rounded-lg text-white tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="scen-b-subsidy" className="block text-slate-300 mb-1">
                  Subsidy (%)
                </label>
                <input
                  id="scen-b-subsidy"
                  type="number"
                  min="0"
                  max="60"
                  value={scenBSubsidyPct}
                  onChange={(e) => setScenBSubsidyPct(Number(e.target.value) || 0)}
                  className="w-full h-9 px-2.5 font-mono bg-[#050915] border border-white/15 rounded-lg text-white tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Side-by-Side Table */}
          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[460px]">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Metric</th>
                  <th className="py-2 px-3 font-medium text-amber-300">Scenario A (Current)</th>
                  <th className="py-2 pl-3 font-medium text-sky-300">Scenario B (What-If)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 tabular-nums text-slate-200">
                <tr>
                  <td className="py-2.5 pr-3 text-slate-400">Monthly Demand</td>
                  <td className="py-2.5 px-3 font-mono">{formatNumber(household.monthlyKwh)} kWh</td>
                  <td className="py-2.5 pl-3 font-mono">{formatNumber(scenBHousehold.monthlyKwh)} kWh</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-slate-400">Recommended Solar</td>
                  <td className="py-2.5 px-3 font-mono">{solar.recommendedKw.toFixed(2)} kW</td>
                  <td className="py-2.5 pl-3 font-mono">{scenBSolar.recommendedKw.toFixed(2)} kW</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-slate-400">Suggested LFP Battery</td>
                  <td className="py-2.5 px-3 font-mono">
                    {backupResult.recommendedBatteryKwh.toFixed(1)} kWh
                  </td>
                  <td className="py-2.5 pl-3 font-mono">
                    {scenBBackup.recommendedBatteryKwh.toFixed(1)} kWh
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-slate-400">Hybrid Net Capex</td>
                  <td className="py-2.5 px-3 font-mono">
                    {formatCurrency(scenAHybridFinancials.netInstallCost, household.currency)}
                  </td>
                  <td className="py-2.5 pl-3 font-mono">
                    {formatCurrency(scenBFinancials.netInstallCost, household.currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-slate-400">Year-1 Savings</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-300">
                    {formatCurrency(scenAHybridFinancials.year1AnnualSavings, household.currency)}
                  </td>
                  <td className="py-2.5 pl-3 font-mono text-emerald-300">
                    {formatCurrency(scenBFinancials.year1AnnualSavings, household.currency)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Recommended Next Steps */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <h3 className="font-display text-base font-semibold text-white mb-3">
          Practical Next Steps Before Installation
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs text-slate-300">
          {[
            'Request 2–3 itemized installer quotes separating PV modules, hybrid inverter, LFP battery, and structural mounting.',
            'Confirm your local utility / DISCOM net-metering eligibility and sanctioned load upgrade requirements.',
            'Have a licensed electrician audit your critical-loads sub-panel and motor surge currents (pumps, refrigerators, AC).',
          ].map((step, i) => (
            <div
              key={step}
              className="rounded-xl bg-[#081024] border border-white/10 p-3.5 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                <strong className="text-white">Step {i + 1}:</strong> {step}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
