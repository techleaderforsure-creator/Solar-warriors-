import {
  ApplianceLoadBreakdown,
  BackupInput,
  BackupRequirementResult,
  CostSavingsResult,
  HouseholdInput,
  MonthlySolarPoint,
  RoofOrientation,
  RoofType,
  ShadingLevel,
  SolarPotentialResult,
  SystemOptionComparison,
  SystemSizeTier,
  YearlyCashflowPoint,
} from '../types/solar';
import {
  APPLIANCE_CATALOG,
  ENGINEERING_ASSUMPTIONS,
  getPresetById,
  MONTH_LABELS,
} from './solarCatalog';

const SHADING_FACTORS: Record<ShadingLevel, number> = {
  none: 1.0,
  light: 0.92,
  moderate: 0.78,
};

const ORIENTATION_FACTORS: Record<RoofOrientation, number> = {
  south: 1.0,
  flat_tilted: 0.96,
  east_west: 0.88,
  north: 0.74,
};

const ROOF_TYPE_FACTORS: Record<RoofType, number> = {
  rcc_flat: 1.0,
  sloped_metal: 0.98,
  sloped_tile: 0.95,
};

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function clampPositive(value: number, fallback = 0): number {
  if (!Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return value;
}

export function calculateSolarPotential(input: HouseholdInput): SolarPotentialResult {
  const preset = getPresetById(input.locationId);
  const roofAreaSqFt = clampPositive(input.roofAreaSqFt, 0);
  const monthlyKwh = clampPositive(input.monthlyKwh, 0);
  const peakSunHours = Math.max(0.5, clampPositive(input.peakSunHours, preset.peakSunHours));
  const targetOffsetRatio = Math.min(1.2, Math.max(0.1, input.targetOffsetPercent / 100));

  const shadingFactor = SHADING_FACTORS[input.shadingLevel];
  const orientationFactor = ORIENTATION_FACTORS[input.roofOrientation];
  const roofTypeFactor = ROOF_TYPE_FACTORS[input.roofType ?? 'rcc_flat'];
  const systemPerformanceRatio =
    ENGINEERING_ASSUMPTIONS.baseSystemPerformanceRatio *
    shadingFactor *
    orientationFactor *
    roofTypeFactor;

  const effectiveDailyYieldKwhPerKw = peakSunHours * systemPerformanceRatio;

  const usableRoofAreaSqFt = roofAreaSqFt * ENGINEERING_ASSUMPTIONS.roofUsableFactor;
  const maxPanelsByRoof = Math.floor(usableRoofAreaSqFt / ENGINEERING_ASSUMPTIONS.panelAreaSqFt);
  const roofMaxKw = roundTo(
    (maxPanelsByRoof * ENGINEERING_ASSUMPTIONS.panelWattageW) / 1000,
    2
  );

  const dailyDemandKwh = monthlyKwh / 30;
  const rawTargetKw =
    effectiveDailyYieldKwhPerKw > 0
      ? (dailyDemandKwh * targetOffsetRatio) / effectiveDailyYieldKwhPerKw
      : 0;
  const targetKwForConsumption = roundTo(rawTargetKw, 2);

  const rawNeededPanels = Math.max(
    0,
    Math.ceil((targetKwForConsumption * 1000) / ENGINEERING_ASSUMPTIONS.panelWattageW)
  );
  const recommendedPanels = Math.min(maxPanelsByRoof, rawNeededPanels);
  const recommendedKw = roundTo(
    (recommendedPanels * ENGINEERING_ASSUMPTIONS.panelWattageW) / 1000,
    2
  );

  const isRoofConstrained = maxPanelsByRoof < rawNeededPanels && rawNeededPanels > 0;

  const monthlyProfile: MonthlySolarPoint[] = MONTH_LABELS.map((month, idx) => {
    const irradianceMult = preset.monthlyIrradianceIndex[idx] ?? 1;
    const generationKwh = Math.round(
      recommendedKw * effectiveDailyYieldKwhPerKw * irradianceMult * DAYS_IN_MONTH[idx]
    );
    const consumptionKwh = Math.round(monthlyKwh);
    return {
      month,
      generationKwh,
      consumptionKwh,
      netSurplusKwh: generationKwh - consumptionKwh,
    };
  });

  const annualGenerationKwh = monthlyProfile.reduce((sum, pt) => sum + pt.generationKwh, 0);
  const dailyGenerationKwh = roundTo(annualGenerationKwh / 365, 1);
  const monthlyAverageGenerationKwh = Math.round(annualGenerationKwh / 12);
  const annualDemandKwh = monthlyKwh * 12;
  const offsetPercent =
    annualDemandKwh > 0
      ? Math.min(150, roundTo((annualGenerationKwh / annualDemandKwh) * 100, 1))
      : 0;

  const annualCo2AvoidedKg = Math.round(annualGenerationKwh * preset.gridCo2KgPerKwh);

  return {
    usableRoofAreaSqFt: Math.round(usableRoofAreaSqFt),
    panelAreaSqFt: ENGINEERING_ASSUMPTIONS.panelAreaSqFt,
    panelWattageW: ENGINEERING_ASSUMPTIONS.panelWattageW,
    maxPanelsByRoof,
    roofMaxKw,
    targetKwForConsumption,
    recommendedKw,
    recommendedPanels,
    isRoofConstrained,
    shadingFactor,
    orientationFactor,
    roofTypeFactor,
    systemPerformanceRatio: roundTo(systemPerformanceRatio, 3),
    effectiveDailyYieldKwhPerKw: roundTo(effectiveDailyYieldKwhPerKw, 2),
    dailyGenerationKwh,
    annualGenerationKwh,
    monthlyAverageGenerationKwh,
    offsetPercent,
    annualCo2AvoidedKg,
    monthlyProfile,
  };
}

export function calculateCostAndSavings(
  input: HouseholdInput,
  solar: SolarPotentialResult,
  options?: {
    overrideSolarKw?: number;
    extraBatteryCost?: number;
    hasBattery?: boolean;
    recommendedBatteryKwh?: number;
  }
): CostSavingsResult {
  const preset = getPresetById(input.locationId);
  const systemKw = options?.overrideSolarKw ?? solar.recommendedKw;
  const batteryCost = options?.extraBatteryCost ?? 0;
  const hasBattery = options?.hasBattery ?? false;
  const batteryKwhForTrajectory = options?.recommendedBatteryKwh ?? 5;

  const scaleFactor = solar.recommendedKw > 0 ? systemKw / solar.recommendedKw : 0;
  const baseAnnualGen =
    solar.recommendedKw > 0
      ? solar.annualGenerationKwh * scaleFactor
      : systemKw * solar.effectiveDailyYieldKwhPerKw * 365;

  const grossSolarCost = systemKw * clampPositive(input.installCostPerKw, preset.installCostPerKw);
  const grossInstallCost = Math.round(grossSolarCost + batteryCost);
  const subsidyRatio = Math.min(0.8, Math.max(0, input.subsidyPercent / 100));
  const subsidyAmount = Math.round(grossInstallCost * subsidyRatio);
  const netInstallCost = Math.max(0, grossInstallCost - subsidyAmount);

  const tariff = clampPositive(input.tariffPerKwh, 0);
  const exportTariff = input.netMeteringEnabled ? tariff * preset.exportTariffRatio : 0;
  const selfConsumptionRatio = hasBattery
    ? ENGINEERING_ASSUMPTIONS.baseSelfConsumptionWithBattery
    : ENGINEERING_ASSUMPTIONS.baseSelfConsumptionWithGridOnly;

  const annualDemandKwh = clampPositive(input.monthlyKwh, 0) * 12;
  const escalationRate = Math.max(0, input.annualTariffEscalationPct) / 100;
  const degradationRate = Math.max(0, input.panelDegradationPct) / 100;
  const discountRate = ENGINEERING_ASSUMPTIONS.discountRatePct / 100;
  const maintenancePerYr = clampPositive(input.annualMaintenanceCost, 0);

  const computeYearSavings = (
    genKwh: number,
    yearTariff: number,
    yearExportTariff: number,
    scRatio: number
  ) => {
    if (genKwh <= 0 || annualDemandKwh <= 0) return 0;
    const directSelfConsumed = Math.min(annualDemandKwh, genKwh * scRatio);
    const remainingDemand = Math.max(0, annualDemandKwh - directSelfConsumed);
    const exportedKwh = Math.max(0, genKwh - directSelfConsumed);

    if (input.netMeteringEnabled) {
      const bankedCreditsValue =
        Math.min(exportedKwh, remainingDemand) * Math.max(yearExportTariff, yearTariff * 0.72);
      const surplusExportValue = Math.max(0, exportedKwh - remainingDemand) * yearExportTariff;
      return directSelfConsumed * yearTariff + bankedCreditsValue + surplusExportValue;
    }

    return directSelfConsumed * yearTariff;
  };

  const year1GrossSavings = Math.round(
    computeYearSavings(baseAnnualGen, tariff, exportTariff, selfConsumptionRatio)
  );
  const year1AnnualSavings = Math.max(0, year1GrossSavings - Math.round(maintenancePerYr));
  const year1MonthlySavings = Math.round(year1AnnualSavings / 12);
  const currentMonthlyBill =
    input.monthlyBill > 0 ? input.monthlyBill : Math.round(input.monthlyKwh * tariff);
  const estimatedNewMonthlyBill = Math.max(0, Math.round(currentMonthlyBill - year1MonthlySavings));

  // Battery-backed net install for 3-way cost trajectory comparison
  const batteryUnitCost = clampPositive(input.batteryCostPerKwh, preset.batteryCostPerKwh);
  const grossBatteryAdder = batteryKwhForTrajectory * batteryUnitCost;
  const netBatteryAdder = Math.round(grossBatteryAdder * (1 - subsidyRatio));
  const solarOnlyNetCapex = Math.round(
    systemKw * clampPositive(input.installCostPerKw, preset.installCostPerKw) * (1 - subsidyRatio)
  );
  const solarBatteryNetCapex = solarOnlyNetCapex + netBatteryAdder;

  const cashflowSeries: YearlyCashflowPoint[] = [];
  let cumulative = -netInstallCost;
  let discountedCumulative = -netInstallCost;
  let simplePaybackYears: number | null = null;
  let discountedPaybackYears: number | null = null;

  let costNoSolar = 0;
  let costSolarOnly = solarOnlyNetCapex;
  let costSolarBattery = solarBatteryNetCapex;

  for (let year = 1; year <= ENGINEERING_ASSUMPTIONS.analysisHorizonYears; year++) {
    const degradationMultiplier = Math.pow(1 - degradationRate, year - 1);
    const tariffMultiplier = Math.pow(1 + escalationRate, year - 1);
    const yearTariff = tariff * tariffMultiplier;
    const yearExportTariff = exportTariff * tariffMultiplier;

    const yearGen = Math.round(baseAnnualGen * degradationMultiplier);
    const grossSavings = computeYearSavings(
      yearGen,
      yearTariff,
      yearExportTariff,
      selfConsumptionRatio
    );
    const yearSavings = Math.round(grossSavings - maintenancePerYr);

    const prevCumulative = cumulative;
    cumulative += yearSavings;

    const prevDiscounted = discountedCumulative;
    discountedCumulative += yearSavings / Math.pow(1 + discountRate, year);

    if (simplePaybackYears === null && cumulative >= 0 && yearSavings > 0) {
      const fraction = Math.abs(prevCumulative) / yearSavings;
      simplePaybackYears = roundTo(year - 1 + fraction, 1);
    }

    if (discountedPaybackYears === null && discountedCumulative >= 0 && yearSavings > 0) {
      const discountedYearCash = yearSavings / Math.pow(1 + discountRate, year);
      const fraction = Math.abs(prevDiscounted) / discountedYearCash;
      discountedPaybackYears = roundTo(year - 1 + fraction, 1);
    }

    // 3-way cumulative electricity expenditure comparison
    const annualGridBillWithoutSolar = annualDemandKwh * yearTariff;
    costNoSolar += annualGridBillWithoutSolar;

    const solarOnlySavings = computeYearSavings(
      yearGen,
      yearTariff,
      yearExportTariff,
      ENGINEERING_ASSUMPTIONS.baseSelfConsumptionWithGridOnly
    );
    costSolarOnly += Math.max(0, annualGridBillWithoutSolar - solarOnlySavings) + maintenancePerYr;

    const solarBatterySavings = computeYearSavings(
      yearGen,
      yearTariff,
      yearExportTariff,
      ENGINEERING_ASSUMPTIONS.baseSelfConsumptionWithBattery
    );
    const batteryReplacement =
      input.includeBatteryReplacementYear12 && year === 12
        ? Math.round(grossBatteryAdder * 0.65)
        : 0;
    costSolarBattery +=
      Math.max(0, annualGridBillWithoutSolar - solarBatterySavings) +
      maintenancePerYr +
      batteryReplacement;

    cashflowSeries.push({
      year,
      annualSavings: yearSavings,
      cumulativeCashflow: Math.round(cumulative),
      generationKwh: yearGen,
      costNoSolarCumulative: Math.round(costNoSolar),
      costSolarOnlyCumulative: Math.round(costSolarOnly),
      costSolarBatteryCumulative: Math.round(costSolarBattery),
    });
  }

  const net25YearSavings =
    cashflowSeries.length > 0 ? cashflowSeries[cashflowSeries.length - 1].cumulativeCashflow : 0;

  const roiPercent25Year =
    netInstallCost > 0 ? Math.round((net25YearSavings / netInstallCost) * 100) : 0;

  const blendedSavingsPerKwh =
    baseAnnualGen > 0 ? roundTo(year1AnnualSavings / baseAnnualGen, 3) : 0;

  // Comparison of multiple system sizes (3 kW, 5 kW, Recommended, 8 kW)
  const candidateSizes = Array.from(
    new Set([3, 5, solar.recommendedKw > 0 ? solar.recommendedKw : 4.1, 8])
  ).sort((a, b) => a - b);

  const sizeTiers: SystemSizeTier[] = candidateSizes.map((kw) => {
    const tierGen = roundTo(kw * solar.effectiveDailyYieldKwhPerKw * 365, 0);
    const tierNet = Math.round(
      kw * clampPositive(input.installCostPerKw, preset.installCostPerKw) * (1 - subsidyRatio)
    );
    const tierYear1Savings = Math.max(
      0,
      Math.round(
        computeYearSavings(tierGen, tariff, exportTariff, selfConsumptionRatio) - maintenancePerYr
      )
    );
    const payback =
      tierYear1Savings > 0 && tierNet > 0 ? roundTo(tierNet / tierYear1Savings, 1) : null;
    const isRec = Math.abs(kw - solar.recommendedKw) < 0.05;

    return {
      label: isRec ? `Recommended (${kw.toFixed(2)} kW)` : `${kw.toFixed(1)} kW Tier`,
      kw: roundTo(kw, 2),
      fitsOnRoof: kw <= solar.roofMaxKw + 0.01,
      netCost: tierNet,
      annualGenerationKwh: tierGen,
      annualSavings: tierYear1Savings,
      paybackYears: payback,
    };
  });

  return {
    grossInstallCost,
    subsidyAmount,
    netInstallCost,
    selfConsumptionRatio,
    blendedSavingsPerKwh,
    year1AnnualSavings,
    year1MonthlySavings,
    estimatedNewMonthlyBill,
    simplePaybackYears,
    discountedPaybackYears,
    net25YearSavings,
    roiPercent25Year,
    cashflowSeries,
    sizeTiers,
  };
}

export function calculateBackupRequirements(
  household: HouseholdInput,
  backup: BackupInput
): BackupRequirementResult {
  const preset = getPresetById(household.locationId);
  const outageHours = Math.max(0, clampPositive(backup.outageHoursPerDay, 0));
  const autonomyDays = Math.max(1, clampPositive(backup.daysOfAutonomy, 1));
  const simultaneity = Math.min(1, Math.max(0.4, backup.simultaneityFactor));

  const breakdown: ApplianceLoadBreakdown[] = [];
  let connectedLoadW = 0;
  let averageWattsTotal = 0;
  let maxSingleExtraSurgeW = 0;

  for (const selection of backup.appliances) {
    if (!selection.selected || selection.quantity <= 0) continue;
    const def = APPLIANCE_CATALOG.find((a) => a.id === selection.id);
    if (!def) continue;

    const unitWatts =
      selection.wattsOverride !== undefined && selection.wattsOverride > 0
        ? Math.round(selection.wattsOverride)
        : def.watts;

    const qty = Math.max(1, Math.round(selection.quantity));
    const duty = Math.min(1, Math.max(0.05, selection.dutyCycle));
    const itemConnectedW = unitWatts * qty;
    const itemAverageW = Math.round(itemConnectedW * duty);
    const singleUnitSurgeDelta = unitWatts * Math.max(0, def.surgeMultiplier - 1);
    const itemPeakSurgeW = Math.round(itemConnectedW + singleUnitSurgeDelta);
    const energyKwhDuringOutage = roundTo((itemAverageW * outageHours) / 1000, 2);

    connectedLoadW += itemConnectedW;
    averageWattsTotal += itemAverageW;
    if (singleUnitSurgeDelta > maxSingleExtraSurgeW) {
      maxSingleExtraSurgeW = singleUnitSurgeDelta;
    }

    breakdown.push({
      id: def.id,
      name: selection.name?.trim() || def.name,
      quantity: qty,
      unitWatts,
      connectedWatts: itemConnectedW,
      averageWatts: itemAverageW,
      surgeWatts: itemPeakSurgeW,
      energyKwhDuringOutage,
    });
  }

  const runningLoadW = Math.round(connectedLoadW * simultaneity);
  const peakSurgeW = Math.round(runningLoadW + maxSingleExtraSurgeW);

  const dailyOutageEnergyKwh = roundTo((averageWattsTotal * outageHours) / 1000, 2);
  const totalAutonomyEnergyKwh = roundTo(dailyOutageEnergyKwh * autonomyDays, 2);
  const requiredEnergyWh = Math.round(totalAutonomyEnergyKwh * 1000);

  const usableBatteryKwh =
    totalAutonomyEnergyKwh / ENGINEERING_ASSUMPTIONS.batteryRoundTripEfficiency;
  const rawNominalBatteryKwh = usableBatteryKwh / ENGINEERING_ASSUMPTIONS.batteryDepthOfDischarge;

  const recommendedBatteryKwh =
    rawNominalBatteryKwh > 0 ? Math.max(2.5, Math.ceil(rawNominalBatteryKwh / 2.5) * 2.5) : 0;

  const batteryRangeMinKwh =
    rawNominalBatteryKwh > 0 ? roundTo(Math.max(2.0, rawNominalBatteryKwh * 0.9), 1) : 0;
  const batteryRangeMaxKwh =
    rawNominalBatteryKwh > 0 ? roundTo(Math.max(2.5, rawNominalBatteryKwh * 1.2), 1) : 0;

  const continuousInverterKw = (runningLoadW * ENGINEERING_ASSUMPTIONS.inverterHeadroomFactor) / 1000;
  const surgeInverterKw = peakSurgeW / 1800;
  const rawInverterKw = Math.max(continuousInverterKw, surgeInverterKw);
  const recommendedInverterKw =
    rawInverterKw > 0 ? Math.max(2.0, Math.ceil(rawInverterKw * 2) / 2) : 0;

  const batteryCostPerKwh = clampPositive(household.batteryCostPerKwh, preset.batteryCostPerKwh);
  const estimatedBatteryCost = Math.round(recommendedBatteryKwh * batteryCostPerKwh);

  const effectiveUsableEnergy =
    recommendedBatteryKwh *
    ENGINEERING_ASSUMPTIONS.batteryDepthOfDischarge *
    ENGINEERING_ASSUMPTIONS.batteryRoundTripEfficiency;
  const estimatedRuntimeHours =
    averageWattsTotal > 0 ? roundTo((effectiveUsableEnergy * 1000) / averageWattsTotal, 1) : 0;

  return {
    connectedLoadW,
    runningLoadW,
    peakSurgeW,
    dailyOutageEnergyKwh,
    requiredEnergyWh,
    totalAutonomyEnergyKwh,
    usableBatteryKwh: roundTo(usableBatteryKwh, 2),
    recommendedBatteryKwh,
    batteryRangeMinKwh,
    batteryRangeMaxKwh,
    recommendedInverterKw,
    estimatedBatteryCost,
    estimatedRuntimeHours,
    breakdown,
  };
}

export function generateSystemOptions(
  household: HouseholdInput,
  solar: SolarPotentialResult,
  backup: BackupRequirementResult,
  outageHoursPerDay: number
): SystemOptionComparison[] {
  const preset = getPresetById(household.locationId);
  const batteryUnitCost = clampPositive(household.batteryCostPerKwh, preset.batteryCostPerKwh);

  const opt1SolarKw = solar.recommendedKw;
  const opt1Financials = calculateCostAndSavings(household, solar, {
    overrideSolarKw: opt1SolarKw,
    extraBatteryCost: 0,
    hasBattery: false,
  });

  const opt2SolarKw = solar.recommendedKw;
  const opt2BatteryKwh = backup.recommendedBatteryKwh > 0 ? backup.recommendedBatteryKwh : 5.0;
  const opt2InverterKw = Math.max(backup.recommendedInverterKw, Math.ceil(opt2SolarKw * 2) / 2);
  const opt2Financials = calculateCostAndSavings(household, solar, {
    overrideSolarKw: opt2SolarKw,
    extraBatteryCost: opt2BatteryKwh * batteryUnitCost,
    hasBattery: true,
    recommendedBatteryKwh: opt2BatteryKwh,
  });
  const opt2BackupHours =
    backup.estimatedRuntimeHours > 0 ? backup.estimatedRuntimeHours : Math.max(4, outageHoursPerDay);

  const opt3SolarKw = solar.isRoofConstrained
    ? solar.roofMaxKw
    : roundTo(Math.min(solar.roofMaxKw, Math.max(solar.recommendedKw, solar.recommendedKw * 1.2)), 2);
  const opt3BatteryKwh = Math.max(10, Math.ceil((opt2BatteryKwh * 1.6) / 2.5) * 2.5);
  const opt3InverterKw = Math.max(opt2InverterKw, Math.ceil(opt3SolarKw * 2) / 2, 5.0);
  const opt3Financials = calculateCostAndSavings(household, solar, {
    overrideSolarKw: opt3SolarKw,
    extraBatteryCost: opt3BatteryKwh * batteryUnitCost,
    hasBattery: true,
    recommendedBatteryKwh: opt3BatteryKwh,
  });
  const opt3BackupHours = roundTo(opt2BackupHours * (opt3BatteryKwh / opt2BatteryKwh), 1);

  const prefersBackup = outageHoursPerDay >= 2 || backup.connectedLoadW > 0;

  return [
    {
      id: 'solar_only',
      name: 'Grid-Tied Solar Only',
      audienceLabel: 'Lowest upfront cost & fastest payback',
      criteriaSummary:
        'Best fit when grid power is reliable (<1 hr/yr outages) and minimizing initial capital cost is the primary objective.',
      solarKw: opt1SolarKw,
      batteryKwh: 0,
      inverterKw: Math.max(1, Math.ceil(opt1SolarKw * 2) / 2),
      grossCost: opt1Financials.grossInstallCost,
      netCost: opt1Financials.netInstallCost,
      costRangeLow: Math.round(opt1Financials.netInstallCost * 0.92),
      costRangeHigh: Math.round(opt1Financials.netInstallCost * 1.1),
      annualSavings: opt1Financials.year1AnnualSavings,
      savingsRangeLow: Math.round(opt1Financials.year1AnnualSavings * 0.88),
      savingsRangeHigh: Math.round(opt1Financials.year1AnnualSavings * 1.08),
      paybackYears: opt1Financials.simplePaybackYears,
      outageBackupHours: 0,
      outageCoverageLabel: 'No backup (anti-islanding shuts off during outage)',
      benefits: [
        `Offsets ~${solar.offsetPercent}% of annual grid electricity demand`,
        'Lowest upfront cost and fastest break-even payback horizon',
        'No battery maintenance or mid-life storage replacement cycle',
      ],
      limitations: [
        'Ordinary grid-tied inverters automatically shut down during power cuts for line safety',
        'Daytime surplus savings depend on local utility net-metering rules',
      ],
      recommendedBadge: !prefersBackup,
    },
    {
      id: 'hybrid_essential',
      name: 'Hybrid Solar + Essential Backup',
      audienceLabel: 'Balanced bill savings & outage protection',
      criteriaSummary: `Selected based on ${outageHoursPerDay}h/day outage target and ${backup.connectedLoadW}W critical load demand.`,
      solarKw: opt2SolarKw,
      batteryKwh: opt2BatteryKwh,
      inverterKw: opt2InverterKw,
      grossCost: opt2Financials.grossInstallCost,
      netCost: opt2Financials.netInstallCost,
      costRangeLow: Math.round(opt2Financials.netInstallCost * 0.92),
      costRangeHigh: Math.round(opt2Financials.netInstallCost * 1.12),
      annualSavings: opt2Financials.year1AnnualSavings,
      savingsRangeLow: Math.round(opt2Financials.year1AnnualSavings * 0.88),
      savingsRangeHigh: Math.round(opt2Financials.year1AnnualSavings * 1.08),
      paybackYears: opt2Financials.simplePaybackYears,
      outageBackupHours: opt2BackupHours,
      outageCoverageLabel: `~${opt2BackupHours} hrs for ${backup.breakdown.length || 'essential'} critical loads`,
      benefits: [
        `Automatic switchover during grid outages with ${opt2BatteryKwh} kWh LFP storage`,
        'Increases daytime solar self-consumption into evening peak hours',
        `Inverter sized for ${backup.peakSurgeW > 0 ? `${(backup.peakSurgeW / 1000).toFixed(1)} kW` : 'essential'} motor starting surges`,
      ],
      limitations: [
        'Higher initial capital cost than grid-tied solar alone',
        backup.breakdown.some((b) => b.id === 'ac_unit')
          ? 'Sustained multi-hour AC cooling during outages will deplete backup faster'
          : 'Heavy HVAC/heating loads stay off the critical-loads sub-panel',
      ],
      recommendedBadge: prefersBackup,
    },
    {
      id: 'extended_resilience',
      name: 'Extended Resilience Microgrid',
      audienceLabel: 'Longer outages & future EV/AC headroom',
      criteriaSummary:
        'Suited for households facing frequent multi-hour blackouts or planning to add high-draw EV or HVAC backup.',
      solarKw: opt3SolarKw,
      batteryKwh: opt3BatteryKwh,
      inverterKw: opt3InverterKw,
      grossCost: opt3Financials.grossInstallCost,
      netCost: opt3Financials.netInstallCost,
      costRangeLow: Math.round(opt3Financials.netInstallCost * 0.92),
      costRangeHigh: Math.round(opt3Financials.netInstallCost * 1.12),
      annualSavings: opt3Financials.year1AnnualSavings,
      savingsRangeLow: Math.round(opt3Financials.year1AnnualSavings * 0.88),
      savingsRangeHigh: Math.round(opt3Financials.year1AnnualSavings * 1.08),
      paybackYears: opt3Financials.simplePaybackYears,
      outageBackupHours: opt3BackupHours,
      outageCoverageLabel: `~${opt3BackupHours} hrs extended autonomy + surge headroom`,
      benefits: [
        `${opt3BatteryKwh} kWh modular LFP storage covers overnight or multi-hour blackouts`,
        `${opt3InverterKw} kW hybrid inverter supports higher concurrent appliance loads`,
        'Future-proofed for EV charging or heat-pump upgrades',
      ],
      limitations: [
        'Longest payback period due to larger battery capacity outlay',
        solar.isRoofConstrained
          ? 'Array size remains capped by available unshaded rooftop area'
          : 'Requires dedicated wall space and critical-loads sub-panel wiring',
      ],
      recommendedBadge: false,
    },
  ];
}
