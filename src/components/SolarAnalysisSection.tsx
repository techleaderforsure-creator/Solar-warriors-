import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Info, SunMedium } from 'lucide-react';
import {
  formatCurrency,
  formatNumber,
  sqftToSqm,
  sqmToSqft,
} from '../engine/formatters';
import { getPresetById, LOCATION_PRESETS } from '../engine/solarCatalog';
import {
  AreaUnit,
  CostSavingsResult,
  EvaluationMode,
  HouseholdInput,
  RoofOrientation,
  RoofType,
  ShadingLevel,
  SolarPotentialResult,
} from '../types/solar';
import { LoadingSun } from './AnimatedCounter';
import { MonthlyGenerationChart, RoofFootprintDiagram } from './Charts';

interface SolarAnalysisSectionProps {
  household: HouseholdInput;
  solar: SolarPotentialResult;
  financials: CostSavingsResult;
  evaluationMode: EvaluationMode;
  onSubmitHousehold: (nextInput: HouseholdInput) => void;
  onValidationError: (title: string, detail: string) => void;
  onGoCostEstimator: () => void;
}

export function SolarAnalysisSection({
  household,
  solar,
  financials,
  evaluationMode,
  onSubmitHousehold,
  onValidationError,
  onGoCostEstimator,
}: SolarAnalysisSectionProps) {
  const preset = getPresetById(household.locationId);

  const [locationId, setLocationId] = useState(household.locationId);
  const [customLocationName, setCustomLocationName] = useState(household.customLocationName);
  const [pinCode, setPinCode] = useState(household.pinCode);
  const [billStr, setBillStr] = useState(
    evaluationMode === 'empty' ? '' : String(household.monthlyBill)
  );
  const [kwhStr, setKwhStr] = useState(
    evaluationMode === 'empty' ? '' : String(household.monthlyKwh)
  );
  const [tariffStr, setTariffStr] = useState(String(household.tariffPerKwh));
  const [areaUnit, setAreaUnit] = useState<AreaUnit>(household.areaUnit);
  const [roofAreaStr, setRoofAreaStr] = useState(
    household.areaUnit === 'sqm'
      ? String(sqftToSqm(household.roofAreaSqFt))
      : String(household.roofAreaSqFt)
  );
  const [roofType, setRoofType] = useState<RoofType>(household.roofType);
  const [shadingLevel, setShadingLevel] = useState<ShadingLevel>(household.shadingLevel);
  const [roofOrientation, setRoofOrientation] = useState<RoofOrientation>(
    household.roofOrientation
  );
  const [isCalculating, setIsCalculating] = useState(false);

  // Sync draft form when user clicks Demo or changes location in header
  useEffect(() => {
    setLocationId(household.locationId);
    setCustomLocationName(household.customLocationName);
    setPinCode(household.pinCode);
    setTariffStr(String(household.tariffPerKwh));
    setAreaUnit(household.areaUnit);
    setRoofAreaStr(
      household.areaUnit === 'sqm'
        ? String(sqftToSqm(household.roofAreaSqFt))
        : String(household.roofAreaSqFt)
    );
    setRoofType(household.roofType);
    setShadingLevel(household.shadingLevel);
    setRoofOrientation(household.roofOrientation);
    if (evaluationMode === 'demo' || evaluationMode === 'user') {
      setBillStr(String(household.monthlyBill));
      setKwhStr(String(household.monthlyKwh));
    }
  }, [household, evaluationMode]);

  const activePreset = getPresetById(locationId);

  const handlePresetChange = (nextLocId: string) => {
    const nextP = getPresetById(nextLocId);
    setLocationId(nextLocId);
    setCustomLocationName(`${nextP.name}, ${nextP.regionLabel}`);
    setPinCode(nextP.samplePinCode);
    setTariffStr(String(nextP.defaultTariffPerKwh));
  };

  const handleUnitToggle = (nextUnit: AreaUnit) => {
    if (nextUnit === areaUnit) return;
    const rawVal = parseFloat(roofAreaStr);
    if (Number.isFinite(rawVal) && rawVal > 0) {
      const converted = nextUnit === 'sqm' ? sqftToSqm(rawVal) : sqmToSqft(rawVal);
      setRoofAreaStr(String(converted));
    }
    setAreaUnit(nextUnit);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedBill = billStr.trim() === '' ? NaN : parseFloat(billStr);
    const parsedKwh = kwhStr.trim() === '' ? NaN : parseFloat(kwhStr);
    const parsedTariff =
      tariffStr.trim() === '' ? activePreset.defaultTariffPerKwh : parseFloat(tariffStr);
    const parsedRoofRaw = parseFloat(roofAreaStr);

    const hasValidBill = Number.isFinite(parsedBill) && parsedBill > 0;
    const hasValidKwh = Number.isFinite(parsedKwh) && parsedKwh > 0;

    if (!hasValidBill && !hasValidKwh) {
      onValidationError(
        'Missing electricity usage',
        'Please enter either your monthly electricity bill or your monthly kWh consumption.'
      );
      return;
    }

    if (!Number.isFinite(parsedTariff) || parsedTariff <= 0) {
      onValidationError(
        'Invalid tariff rate',
        'Electricity tariff per kWh must be greater than zero.'
      );
      return;
    }

    if (!Number.isFinite(parsedRoofRaw) || parsedRoofRaw < 50) {
      onValidationError(
        'Invalid rooftop area',
        `Please enter a usable rooftop area of at least ${areaUnit === 'sqft' ? '50 sq ft' : '5 m²'}.`
      );
      return;
    }

    const roofAreaSqFt = areaUnit === 'sqm' ? sqmToSqft(parsedRoofRaw) : Math.round(parsedRoofRaw);

    let resolvedKwh = hasValidKwh ? Math.round(parsedKwh) : 0;
    let resolvedBill = hasValidBill ? Math.round(parsedBill) : 0;

    if (!hasValidKwh && hasValidBill) {
      resolvedKwh = Math.max(10, Math.round(resolvedBill / parsedTariff));
    } else if (hasValidKwh && !hasValidBill) {
      resolvedBill = Math.round(resolvedKwh * parsedTariff);
    }

    const nextHousehold: HouseholdInput = {
      ...household,
      locationId: activePreset.id,
      customLocationName: customLocationName.trim() || `${activePreset.name}, ${activePreset.regionLabel}`,
      pinCode: pinCode.trim(),
      currency: activePreset.currency,
      peakSunHours: activePreset.peakSunHours,
      installCostPerKw:
        locationId === household.locationId
          ? household.installCostPerKw
          : activePreset.installCostPerKw,
      batteryCostPerKwh:
        locationId === household.locationId
          ? household.batteryCostPerKwh
          : activePreset.batteryCostPerKwh,
      subsidyPercent:
        locationId === household.locationId
          ? household.subsidyPercent
          : activePreset.defaultSubsidyPercent,
      monthlyKwh: resolvedKwh,
      monthlyBill: resolvedBill,
      tariffPerKwh: parsedTariff,
      roofAreaSqFt,
      areaUnit,
      roofType,
      shadingLevel,
      roofOrientation,
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      onSubmitHousehold(nextHousehold);
      return;
    }

    setIsCalculating(true);
    window.setTimeout(() => {
      setIsCalculating(false);
      onSubmitHousehold(nextHousehold);
    }, 220);
  };

  const billProvided = billStr.trim() !== '' && parseFloat(billStr) > 0;
  const kwhProvided = kwhStr.trim() !== '' && parseFloat(kwhStr) > 0;
  const tariffVal = parseFloat(tariffStr);
  const canCrossEstimate = Number.isFinite(tariffVal) && tariffVal > 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form: Analyze Your Home */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 glass-panel rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Analyze Your Home</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Enter your bill or kWh consumption and rooftop space to generate estimates.
              </p>
            </div>
            <SunMedium className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="sa-location" className="block text-xs font-medium text-slate-300 mb-1">
                Location Preset
              </label>
              <select
                id="sa-location"
                value={locationId}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none"
              >
                {LOCATION_PRESETS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}, {loc.regionLabel} ({loc.currency})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sa-city" className="block text-xs font-medium text-slate-300 mb-1">
                City / Area Name
              </label>
              <input
                id="sa-city"
                type="text"
                value={customLocationName}
                onChange={(e) => setCustomLocationName(e.target.value)}
                placeholder="e.g., Indiranagar, Bengaluru"
                className="w-full h-10 px-3 text-sm bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sa-pincode" className="block text-xs font-medium text-slate-300 mb-1">
                PIN / Postal Code
              </label>
              <input
                id="sa-pincode"
                type="text"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="e.g., 560001"
                className="w-full h-10 px-3 text-sm font-mono bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="sa-bill" className="block text-xs font-medium text-slate-300 mb-1">
                Avg. Monthly Bill ({activePreset.currency})
              </label>
              <input
                id="sa-bill"
                type="number"
                min="0"
                step="any"
                value={billStr}
                onChange={(e) => setBillStr(e.target.value)}
                placeholder="e.g., 4400"
                className="w-full h-10 px-3 text-sm font-mono bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="sa-kwh" className="block text-xs font-medium text-slate-300 mb-1">
                Monthly Usage (kWh, optional)
              </label>
              <input
                id="sa-kwh"
                type="number"
                min="0"
                step="any"
                value={kwhStr}
                onChange={(e) => setKwhStr(e.target.value)}
                placeholder={
                  billProvided && canCrossEstimate
                    ? `Est. ~${Math.round(parseFloat(billStr) / tariffVal)} kWh`
                    : 'e.g., 540'
                }
                className="w-full h-10 px-3 text-sm font-mono bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <p className="text-[11px] text-slate-400 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {billProvided && !kwhProvided
                    ? canCrossEstimate
                      ? `Consumption will be estimated from your bill using ${tariffVal.toFixed(
                          2
                        )} ${activePreset.currency}/kWh.`
                      : 'Enter a tariff rate below so consumption can be estimated from your bill.'
                    : kwhProvided && !billProvided
                    ? canCrossEstimate
                      ? `Monthly bill will be estimated from kWh using ${tariffVal.toFixed(
                          2
                        )} ${activePreset.currency}/kWh.`
                      : 'Enter a tariff rate below to estimate your monthly bill.'
                    : 'Enter either monthly bill or kWh usage. Leave one blank to estimate it from tariff.'}
                </span>
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="sa-roof-area" className="text-xs font-medium text-slate-300">
                  Available Roof Area
                </label>
                <div className="inline-flex rounded-md border border-white/15 overflow-hidden text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('sqft')}
                    className={`px-2 py-0.5 cursor-pointer ${
                      areaUnit === 'sqft'
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-[#081024] text-slate-300'
                    }`}
                  >
                    sq ft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('sqm')}
                    className={`px-2 py-0.5 cursor-pointer ${
                      areaUnit === 'sqm'
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-[#081024] text-slate-300'
                    }`}
                  >
                    m²
                  </button>
                </div>
              </div>
              <input
                id="sa-roof-area"
                type="number"
                min="1"
                step="any"
                value={roofAreaStr}
                onChange={(e) => setRoofAreaStr(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="sa-tariff" className="block text-xs font-medium text-slate-300 mb-1">
                Electricity Tariff ({activePreset.currency}/kWh)
              </label>
              <input
                id="sa-tariff"
                type="number"
                min="0.01"
                step="0.01"
                value={tariffStr}
                onChange={(e) => setTariffStr(e.target.value)}
                placeholder={String(activePreset.defaultTariffPerKwh)}
                className="w-full h-10 px-3 text-sm font-mono bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="sa-roof-type" className="block text-xs font-medium text-slate-300 mb-1">
                Roof Type
              </label>
              <select
                id="sa-roof-type"
                value={roofType}
                onChange={(e) => setRoofType(e.target.value as RoofType)}
                className="w-full h-10 px-3 text-sm bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="rcc_flat">RCC Concrete Flat Roof</option>
                <option value="sloped_metal">Sloped Metal / Tin Shed</option>
                <option value="sloped_tile">Sloped Clay / Tile Roof</option>
              </select>
            </div>

            <div>
              <label htmlFor="sa-shading" className="block text-xs font-medium text-slate-300 mb-1">
                Shading Condition
              </label>
              <select
                id="sa-shading"
                value={shadingLevel}
                onChange={(e) => setShadingLevel(e.target.value as ShadingLevel)}
                className="w-full h-10 px-3 text-sm bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="none">Unshaded (100% exposure)</option>
                <option value="light">Light Shading (-8% yield)</option>
                <option value="moderate">Moderate Shading (-22% yield)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="sa-orientation"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Roof Tilt &amp; Orientation
              </label>
              <select
                id="sa-orientation"
                value={roofOrientation}
                onChange={(e) => setRoofOrientation(e.target.value as RoofOrientation)}
                className="w-full h-10 px-3 text-sm bg-[#081024] border border-white/15 rounded-xl text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="south">South-Facing Optimal Tilt (100%)</option>
                <option value="flat_tilted">Flat Roof Elevated Racking (96%)</option>
                <option value="east_west">East / West Split Array (88%)</option>
                <option value="north">North-Facing Slope (74%)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            {isCalculating ? (
              <LoadingSun label="Calculating rooftop potential..." />
            ) : (
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 rounded-xl hover:from-amber-300 hover:to-amber-400 transition-all whitespace-nowrap cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Calculate Solar Potential</span>
              </button>
            )}
          </div>
        </form>

        {/* Results Pane */}
        <div className="lg:col-span-7 space-y-5">
          {evaluationMode === 'empty' ? (
            <div className="glass-panel rounded-2xl p-6 sm:p-8 border border-white/10 space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-amber-300">
                Illustrative Output Preview
              </p>
              <h3 className="font-display text-lg font-semibold text-white">
                Submit Your Household Profile to Reveal Solar Sizing
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Once you submit the form on the left, this panel will compute your roof-constrained
                system size (kW), daily and monthly generation, rooftop panel layout, estimated
                upfront investment, and transparent assumption blocks.
              </p>
            </div>
          ) : (
            <>
              <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      Illustrative Solar Sizing Summary
                    </h3>
                    <p className="text-xs text-slate-400">
                      {evaluationMode === 'demo'
                        ? 'DEMO MODE sample household'
                        : 'Based on your submitted inputs'}{' '}
                      · {solar.isRoofConstrained ? 'Roof area capped array size' : 'Demand-matched array size'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoCostEstimator}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-lg hover:bg-emerald-500/20 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Explore Cost &amp; Payback</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: 'System Capacity',
                      value: `${solar.recommendedKw.toFixed(2)} kW`,
                      sub: `${solar.recommendedPanels} panels (${solar.panelWattageW}W)`,
                    },
                    {
                      label: 'Daily / Monthly Gen.',
                      value: `${solar.dailyGenerationKwh} / ${formatNumber(
                        solar.monthlyAverageGenerationKwh
                      )} kWh`,
                      sub: `${formatNumber(solar.annualGenerationKwh)} kWh/yr simulated`,
                    },
                    {
                      label: 'Approx. Install Cost',
                      value: formatCurrency(financials.netInstallCost, household.currency),
                      sub: `Gross ${formatCurrency(financials.grossInstallCost, household.currency)}`,
                    },
                    {
                      label: 'Monthly / Annual Savings',
                      value: `${formatCurrency(
                        financials.year1MonthlySavings,
                        household.currency
                      )} / mo`,
                      sub: `${formatCurrency(
                        financials.year1AnnualSavings,
                        household.currency
                      )}/yr`,
                    },
                    {
                      label: 'Payback Period',
                      value:
                        financials.simplePaybackYears !== null
                          ? `${financials.simplePaybackYears.toFixed(1)} yrs`
                          : '>25 yrs',
                      sub: `Offset ${solar.offsetPercent}% of demand`,
                    },
                    {
                      label: 'Annual CO₂ Avoided',
                      value: `${formatNumber(solar.annualCo2AvoidedKg)} kg`,
                      sub: `Grid factor ${preset.gridCo2KgPerKwh} kg/kWh`,
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl bg-[#070d1f] border border-white/10 p-3.5"
                    >
                      <p className="text-[11px] text-slate-400">{stat.label}</p>
                      <p className="font-mono text-base sm:text-lg font-bold text-white mt-1 tabular-nums">
                        {stat.value}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">{stat.sub}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="glass-panel rounded-2xl p-5">
                  <h4 className="font-display text-sm font-semibold text-white mb-3">
                    Rooftop Panel Footprint
                  </h4>
                  <RoofFootprintDiagram solar={solar} />
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <h4 className="font-display text-sm font-semibold text-white mb-3">
                    Simulated Monthly Profile
                  </h4>
                  <MonthlyGenerationChart data={solar.monthlyProfile} />
                </div>
              </div>

              {/* Transparent Data Provenance Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-panel rounded-2xl p-4 space-y-1.5 border border-sky-400/20">
                  <p className="text-xs font-mono uppercase tracking-wider text-sky-300">
                    1. User-Provided Inputs
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums">
                    Demand: {formatNumber(household.monthlyKwh)} kWh/mo (Bill{' '}
                    {formatCurrency(household.monthlyBill, household.currency)})
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums">
                    Roof: {formatNumber(household.roofAreaSqFt)} sq ft · {household.roofType} ·{' '}
                    {household.shadingLevel} shade
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-4 space-y-1.5 border border-amber-400/20">
                  <p className="text-xs font-mono uppercase tracking-wider text-amber-300">
                    2. Regional Reference Preset
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums">
                    {preset.name}: {household.peakSunHours} peak sun hrs/day (illustrative)
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums">
                    Ref. benchmark: {formatCurrency(household.installCostPerKw, household.currency)}
                    /kW · {household.subsidyPercent}% subsidy
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-4 space-y-1.5 border border-emerald-400/20">
                  <p className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                    3. Calculated Assumptions
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums">
                    Usable factor 78% ({solar.usableRoofAreaSqFt} sq ft) · PR{' '}
                    {(solar.systemPerformanceRatio * 100).toFixed(1)}%
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums">
                    Specific yield: {solar.effectiveDailyYieldKwhPerKw} kWh/kW/day
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
