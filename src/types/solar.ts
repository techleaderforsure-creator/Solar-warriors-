export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'AUD';

export type ShadingLevel = 'none' | 'light' | 'moderate';

export type RoofOrientation = 'south' | 'east_west' | 'flat_tilted' | 'north';

export type RoofType = 'rcc_flat' | 'sloped_tile' | 'sloped_metal';

export type AreaUnit = 'sqft' | 'sqm';

export type NavSectionId =
  | 'dashboard'
  | 'solar-analysis'
  | 'cost-estimator'
  | 'backup-advisor'
  | 'recommendations'
  | 'about';

export type EvaluationMode = 'empty' | 'demo' | 'user';

export interface LocationPreset {
  id: string;
  name: string;
  regionLabel: string;
  samplePinCode: string;
  currency: CurrencyCode;
  peakSunHours: number;
  monthlyIrradianceIndex: number[];
  defaultTariffPerKwh: number;
  exportTariffRatio: number;
  installCostPerKw: number;
  batteryCostPerKwh: number;
  defaultSubsidyPercent: number;
  gridCo2KgPerKwh: number;
  typicalOutageHours: number;
}

export interface HouseholdInput {
  locationId: string;
  customLocationName: string;
  pinCode: string;
  currency: CurrencyCode;
  peakSunHours: number;
  monthlyKwh: number;
  monthlyBill: number;
  tariffPerKwh: number;
  roofAreaSqFt: number;
  areaUnit: AreaUnit;
  roofType: RoofType;
  shadingLevel: ShadingLevel;
  roofOrientation: RoofOrientation;
  subsidyPercent: number;
  targetOffsetPercent: number;
  netMeteringEnabled: boolean;
  installCostPerKw: number;
  batteryCostPerKwh: number;
  annualTariffEscalationPct: number;
  panelDegradationPct: number;
  annualMaintenanceCost: number;
  includeBatteryReplacementYear12: boolean;
}

export interface ApplianceDefinition {
  id: string;
  name: string;
  category: 'essential' | 'comfort' | 'heavy';
  watts: number;
  surgeMultiplier: number;
  defaultDutyCycle: number;
  defaultSelected: boolean;
}

export interface ApplianceSelection {
  id: string;
  name?: string;
  wattsOverride?: number;
  selected: boolean;
  quantity: number;
  dutyCycle: number;
}

export interface BackupInput {
  outageHoursPerDay: number;
  daysOfAutonomy: number;
  simultaneityFactor: number;
  appliances: ApplianceSelection[];
}

export interface MonthlySolarPoint {
  month: string;
  generationKwh: number;
  consumptionKwh: number;
  netSurplusKwh: number;
}

export interface SolarPotentialResult {
  usableRoofAreaSqFt: number;
  panelAreaSqFt: number;
  panelWattageW: number;
  maxPanelsByRoof: number;
  roofMaxKw: number;
  targetKwForConsumption: number;
  recommendedKw: number;
  recommendedPanels: number;
  isRoofConstrained: boolean;
  shadingFactor: number;
  orientationFactor: number;
  roofTypeFactor: number;
  systemPerformanceRatio: number;
  effectiveDailyYieldKwhPerKw: number;
  dailyGenerationKwh: number;
  annualGenerationKwh: number;
  monthlyAverageGenerationKwh: number;
  offsetPercent: number;
  annualCo2AvoidedKg: number;
  monthlyProfile: MonthlySolarPoint[];
}

export interface YearlyCashflowPoint {
  year: number;
  annualSavings: number;
  cumulativeCashflow: number;
  generationKwh: number;
  costNoSolarCumulative: number;
  costSolarOnlyCumulative: number;
  costSolarBatteryCumulative: number;
}

export interface SystemSizeTier {
  label: string;
  kw: number;
  fitsOnRoof: boolean;
  netCost: number;
  annualGenerationKwh: number;
  annualSavings: number;
  paybackYears: number | null;
}

export interface CostSavingsResult {
  grossInstallCost: number;
  subsidyAmount: number;
  netInstallCost: number;
  selfConsumptionRatio: number;
  blendedSavingsPerKwh: number;
  year1AnnualSavings: number;
  year1MonthlySavings: number;
  estimatedNewMonthlyBill: number;
  simplePaybackYears: number | null;
  discountedPaybackYears: number | null;
  net25YearSavings: number;
  roiPercent25Year: number;
  cashflowSeries: YearlyCashflowPoint[];
  sizeTiers: SystemSizeTier[];
}

export interface ApplianceLoadBreakdown {
  id: string;
  name: string;
  quantity: number;
  unitWatts: number;
  connectedWatts: number;
  averageWatts: number;
  surgeWatts: number;
  energyKwhDuringOutage: number;
}

export interface BackupRequirementResult {
  connectedLoadW: number;
  runningLoadW: number;
  peakSurgeW: number;
  dailyOutageEnergyKwh: number;
  requiredEnergyWh: number;
  totalAutonomyEnergyKwh: number;
  usableBatteryKwh: number;
  recommendedBatteryKwh: number;
  batteryRangeMinKwh: number;
  batteryRangeMaxKwh: number;
  recommendedInverterKw: number;
  estimatedBatteryCost: number;
  estimatedRuntimeHours: number;
  breakdown: ApplianceLoadBreakdown[];
}

export interface SystemOptionComparison {
  id: 'solar_only' | 'hybrid_essential' | 'extended_resilience';
  name: string;
  audienceLabel: string;
  criteriaSummary: string;
  solarKw: number;
  batteryKwh: number;
  inverterKw: number;
  grossCost: number;
  netCost: number;
  costRangeLow: number;
  costRangeHigh: number;
  annualSavings: number;
  savingsRangeLow: number;
  savingsRangeHigh: number;
  paybackYears: number | null;
  outageBackupHours: number;
  outageCoverageLabel: string;
  benefits: string[];
  limitations: string[];
  recommendedBadge: boolean;
}

export interface AiAdvisoryBrief {
  executiveSummary: string;
  recommendedPath: string;
  keyRisksAndConstraints: string[];
  optimizationActions: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}
