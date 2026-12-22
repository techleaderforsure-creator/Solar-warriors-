import { useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  Calculator,
  Clock,
  Info,
  Receipt,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SunMedium,
  Wallet,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../engine/formatters';
import { getPresetById } from '../engine/solarCatalog';
import {
  BackupRequirementResult,
  CostSavingsResult,
  EvaluationMode,
  HouseholdInput,
  NavSectionId,
  SolarPotentialResult,
} from '../types/solar';
import { AnimatedCounter } from './AnimatedCounter';
import { CostTrajectoryChart, MonthlyGenerationChart } from './Charts';

interface DashboardViewProps {
  evaluationMode: EvaluationMode;
  household: HouseholdInput;
  solar: SolarPotentialResult;
  financials: CostSavingsResult;
  backup: BackupRequirementResult;
  onNavigate: (section: NavSectionId) => void;
  onLoadDemo: () => void;
  onResetToEmpty: () => void;
}

interface MetricCardInfo {
  id: string;
  label: string;
  displayValue: React.ReactNode;
  explanation: string;
  tooltip: string;
  icon: typeof Receipt;
  accentColor: string;
  barWidthPct: number;
  subValues: number[];
}

export function DashboardView({
  evaluationMode,
  household,
  solar,
  financials,
  backup,
  onNavigate,
  onLoadDemo,
  onResetToEmpty,
}: DashboardViewProps) {
  const [openTooltipId, setOpenTooltipId] = useState<string | null>(null);
  const preset = getPresetById(household.locationId);

  if (evaluationMode === 'empty') {
    return (
      <div className="space-y-6">
        <div className="glass-panel rounded-2xl p-6 sm:p-8 border border-amber-400/25">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-amber-300">
              Household Evaluation Not Yet Run
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
              Ready to Analyze Your Home Solar &amp; Backup Profile
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Solar Sync displays personalized rooftop capacity, savings, payback, and outage
              backup metrics only after you enter your household details or load a clearly labeled
              demonstration scenario.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('solar-analysis')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Analyze Your Home</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-xl hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Load Demo Household</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              title: 'Monthly Electricity Bill',
              desc: 'Calculated from your bill or kWh usage and local tariff',
              icon: Receipt,
            },
            {
              title: 'Estimated Solar Potential',
              desc: 'Sized against your unshaded roof area and regional irradiance',
              icon: Sun,
            },
            {
              title: 'Estimated Annual Savings',
              desc: 'Models self-consumption, net-metering credits, and maintenance',
              icon: Wallet,
            },
            {
              title: 'Estimated Payback Period',
              desc: 'Tracks cumulative cashflow across a 25-year system horizon',
              icon: Clock,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="glass-panel rounded-2xl p-5 border border-white/10 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">{card.title}</span>
                  <Icon className="w-4 h-4 text-slate-500" aria-hidden="true" />
                </div>
                <p className="font-mono text-xl font-semibold text-slate-500 tabular-nums">
                  Awaiting input
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const effectiveMonthlyBill =
    household.monthlyBill > 0
      ? household.monthlyBill
      : Math.round(household.monthlyKwh * household.tariffPerKwh);

  const billReductionPct =
    effectiveMonthlyBill > 0
      ? Math.min(100, Math.round((financials.year1MonthlySavings / effectiveMonthlyBill) * 100))
      : 0;

  const metrics: MetricCardInfo[] = [
    {
      id: 'bill',
      label: 'Monthly Electricity Bill',
      displayValue: (
        <AnimatedCounter
          value={effectiveMonthlyBill}
          formatter={(v) => formatCurrency(Math.round(v), household.currency)}
        />
      ),
      explanation: `${formatNumber(household.monthlyKwh)} kWh/mo · Est. post-solar bill ${formatCurrency(
        financials.estimatedNewMonthlyBill,
        household.currency
      )}`,
      tooltip: `Derived from your input (${formatNumber(
        household.monthlyKwh
      )} kWh/mo at ${household.tariffPerKwh.toFixed(2)}/kWh). Estimated post-solar bill reflects ${Math.round(
        financials.selfConsumptionRatio * 100
      )}% self-consumption + net metering credits.`,
      icon: Receipt,
      accentColor: '#38bdf8',
      barWidthPct: Math.min(100, Math.max(15, billReductionPct)),
      subValues: [78, 84, 92, 88, 95, 100],
    },
    {
      id: 'potential',
      label: 'Estimated Solar Potential',
      displayValue: (
        <AnimatedCounter value={solar.recommendedKw} formatter={(v) => `${v.toFixed(2)} kW`} />
      ),
      explanation: `${formatNumber(solar.annualGenerationKwh)} kWh/yr · ${solar.offsetPercent}% demand offset`,
      tooltip: `Calculated from ${solar.usableRoofAreaSqFt} sq ft usable roof (${solar.recommendedPanels} × ${solar.panelWattageW}W panels), ${household.peakSunHours} peak sun hrs/day, and ${(
        solar.systemPerformanceRatio * 100
      ).toFixed(0)}% system performance ratio.`,
      icon: Sun,
      accentColor: '#fbbf24',
      barWidthPct: Math.min(100, Math.max(12, Math.round(solar.offsetPercent))),
      subValues: solar.monthlyProfile.slice(0, 6).map((m) => m.generationKwh),
    },
    {
      id: 'savings',
      label: 'Estimated Annual Savings',
      displayValue: (
        <AnimatedCounter
          value={financials.year1AnnualSavings}
          formatter={(v) => formatCurrency(Math.round(v), household.currency)}
        />
      ),
      explanation: `~${formatCurrency(
        financials.year1MonthlySavings,
        household.currency
      )}/mo · 25-yr net ${formatCurrency(financials.net25YearSavings, household.currency)}`,
      tooltip: `Year-1 savings after ${formatCurrency(
        household.annualMaintenanceCost,
        household.currency
      )}/yr maintenance. 25-year net trajectory assumes ${
        household.annualTariffEscalationPct
      }%/yr tariff growth and ${household.panelDegradationPct}%/yr panel degradation.`,
      icon: Wallet,
      accentColor: '#10b981',
      barWidthPct: Math.min(100, Math.max(18, Math.round(billReductionPct))),
      subValues: financials.cashflowSeries
        .filter((_, idx) => idx % 4 === 0)
        .slice(0, 6)
        .map((c) => Math.max(1, c.annualSavings)),
    },
    {
      id: 'payback',
      label: 'Estimated Payback Period',
      displayValue:
        financials.simplePaybackYears !== null ? (
          <AnimatedCounter
            value={financials.simplePaybackYears}
            formatter={(v) => `${v.toFixed(1)} yrs`}
          />
        ) : (
          <span className="tabular-nums">&gt;25 yrs</span>
        ),
      explanation: `Net install ${formatCurrency(
        financials.netInstallCost,
        household.currency
      )} (${household.subsidyPercent}% subsidy)`,
      tooltip: `Simple payback divides net capex after ${household.subsidyPercent}% subsidy by cumulative annual savings. Discounted payback (5% rate) is ${
        financials.discountedPaybackYears !== null
          ? `${financials.discountedPaybackYears.toFixed(1)} yrs`
          : '>25 yrs'
      }.`,
      icon: Clock,
      accentColor: '#a78bfa',
      barWidthPct:
        financials.simplePaybackYears !== null
          ? Math.min(100, Math.max(16, Math.round((1 - financials.simplePaybackYears / 25) * 100)))
          : 15,
      subValues: [20, 35, 50, 68, 85, 100],
    },
  ];

  return (
    <div className="space-y-6">
      {evaluationMode === 'demo' ? (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-300">
              DEMO MODE — Illustrative Sample Household ({preset.name}, PIN {household.pinCode})
            </p>
            <p className="text-xs text-slate-300">
              These figures come from an example household profile for demonstration only. Enter
              your own bill and rooftop metrics to evaluate your home.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('solar-analysis')}
              className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              Analyze My Home
            </button>
            <button
              type="button"
              onClick={onResetToEmpty}
              className="px-3 py-2 text-xs font-medium text-slate-300 bg-white/5 border border-white/15 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              Clear Demo
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-sky-500/10 border border-sky-400/25 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-sky-300">
              Submitted Household Evaluation — {household.customLocationName || preset.name}
              {household.pinCode ? ` (PIN ${household.pinCode})` : ''}
            </p>
            <p className="text-xs text-slate-300">
              Results below combine your household inputs with transparent regional presets and
              engineering estimates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('solar-analysis')}
            className="px-3.5 py-2 text-xs font-medium text-sky-200 bg-white/5 border border-sky-400/30 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            Edit Household Inputs
          </button>
        </div>
      )}

      {/* 4 Glassmorphism KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          const isTooltipOpen = openTooltipId === metric.id;
          const maxSub = Math.max(1, ...metric.subValues);

          return (
            <div
              key={metric.id}
              className="glass-panel glass-panel-hover rounded-2xl p-5 relative flex flex-col justify-between gap-3.5 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${metric.accentColor}1f` }}
                  >
                    <Icon
                      className="w-4 h-4"
                      style={{ color: metric.accentColor }}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-xs font-medium text-slate-300 leading-tight">
                    {metric.label}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenTooltipId(isTooltipOpen ? null : metric.id)}
                  aria-label={`Explain calculation for ${metric.label}`}
                  aria-expanded={isTooltipOpen}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {metric.displayValue}
                </div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed tabular-nums">
                  {metric.explanation}
                </p>
              </div>

              {/* Mini Sparkline & Visual Progress Indicator */}
              <div className="space-y-2 pt-1">
                <div className="flex items-end gap-1 h-7" aria-hidden="true">
                  {metric.subValues.map((v, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-xs transition-all"
                      style={{
                        height: `${Math.max(18, Math.round((v / maxSub) * 100))}%`,
                        backgroundColor: metric.accentColor,
                        opacity: 0.35 + (i / metric.subValues.length) * 0.55,
                      }}
                    />
                  ))}
                </div>
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${metric.barWidthPct}%`,
                      backgroundColor: metric.accentColor,
                    }}
                  />
                </div>
              </div>

              {isTooltipOpen && (
                <div className="mt-1 rounded-xl bg-[#060c1d] border border-white/15 p-3 text-xs text-slate-200 leading-relaxed">
                  {metric.tooltip}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Simulated Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="glass-panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Simulated Monthly Solar Generation
              </h3>
              <p className="text-xs text-slate-400">
                Illustrative output modeled using regional seasonal irradiance indices
              </p>
            </div>
            <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-400/25 px-2 py-1 rounded">
              Simulated Profile
            </span>
          </div>
          <MonthlyGenerationChart data={solar.monthlyProfile} />
        </section>

        <section className="glass-panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Simulated 25-Year Electricity Spend
              </h3>
              <p className="text-xs text-slate-400">
                Illustrative cumulative grid cost vs. solar-only and solar + battery
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-2 py-1 rounded">
              Simulated Trajectory
            </span>
          </div>
          <CostTrajectoryChart
            series={financials.cashflowSeries}
            currency={household.currency}
          />
        </section>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('solar-analysis')}
          className="glass-panel glass-panel-hover rounded-2xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-xs font-mono text-amber-300">Step 1</p>
            <p className="text-sm font-semibold text-white mt-0.5">Solar Analysis</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {solar.recommendedPanels} panels · {solar.roofMaxKw.toFixed(1)} kW roof limit
            </p>
          </div>
          <SunMedium className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cost-estimator')}
          className="glass-panel glass-panel-hover rounded-2xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-xs font-mono text-emerald-300">Step 2</p>
            <p className="text-sm font-semibold text-white mt-0.5">Cost Estimator</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Compare 3 kW / 5 kW / {solar.recommendedKw.toFixed(1)} kW tiers
            </p>
          </div>
          <Calculator className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('backup-advisor')}
          className="glass-panel glass-panel-hover rounded-2xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-xs font-mono text-sky-300">Step 3</p>
            <p className="text-sm font-semibold text-white mt-0.5">Backup Advisor</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {backup.recommendedBatteryKwh.toFixed(1)} kWh battery · {backup.recommendedInverterKw.toFixed(1)} kW inverter
            </p>
          </div>
          <BatteryCharging className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('recommendations')}
          className="glass-panel glass-panel-hover rounded-2xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-xs font-mono text-violet-300">Step 4</p>
            <p className="text-sm font-semibold text-white mt-0.5">Recommendations</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Scenario A vs B &amp; AI Advisory Brief
            </p>
          </div>
          <SlidersHorizontal className="w-5 h-5 text-violet-400 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
