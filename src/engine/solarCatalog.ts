import {
  ApplianceDefinition,
  BackupInput,
  CurrencyCode,
  HouseholdInput,
  LocationPreset,
} from '../types/solar';

export const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const ENGINEERING_ASSUMPTIONS = {
  panelWattageW: 410,
  panelAreaSqFt: 21.3, // ~1.98 m² standard residential 410W mono-PERC module
  roofUsableFactor: 0.78, // setbacks, walkways, vents, and row spacing
  baseSystemPerformanceRatio: 0.84, // inverter, DC/AC wiring, mismatch, temp & soiling losses
  batteryDepthOfDischarge: 0.85, // LFP safe usable window
  batteryRoundTripEfficiency: 0.92,
  inverterHeadroomFactor: 1.25, // continuous load margin
  baseSelfConsumptionWithGridOnly: 0.45,
  baseSelfConsumptionWithBattery: 0.82,
  discountRatePct: 5.0, // for discounted payback
  analysisHorizonYears: 25,
};

export const LOCATION_PRESETS: LocationPreset[] = [
  {
    id: 'bengaluru_in',
    name: 'Bengaluru',
    regionLabel: 'Karnataka, India',
    samplePinCode: '560001',
    currency: 'INR',
    peakSunHours: 5.2,
    monthlyIrradianceIndex: [1.05, 1.15, 1.24, 1.18, 1.04, 0.82, 0.74, 0.79, 0.91, 0.98, 1.01, 1.03],
    defaultTariffPerKwh: 8.2,
    exportTariffRatio: 0.45,
    installCostPerKw: 54000,
    batteryCostPerKwh: 22000,
    defaultSubsidyPercent: 20,
    gridCo2KgPerKwh: 0.71,
    typicalOutageHours: 4,
  },
  {
    id: 'mumbai_in',
    name: 'Mumbai',
    regionLabel: 'Maharashtra, India',
    samplePinCode: '400001',
    currency: 'INR',
    peakSunHours: 5.0,
    monthlyIrradianceIndex: [1.06, 1.16, 1.24, 1.22, 1.15, 0.73, 0.61, 0.67, 0.88, 1.06, 1.08, 1.04],
    defaultTariffPerKwh: 10.8,
    exportTariffRatio: 0.45,
    installCostPerKw: 58000,
    batteryCostPerKwh: 23000,
    defaultSubsidyPercent: 18,
    gridCo2KgPerKwh: 0.71,
    typicalOutageHours: 2,
  },
  {
    id: 'delhi_in',
    name: 'Delhi NCR',
    regionLabel: 'Northern India',
    samplePinCode: '110001',
    currency: 'INR',
    peakSunHours: 5.1,
    monthlyIrradianceIndex: [0.81, 0.98, 1.16, 1.26, 1.28, 1.14, 0.91, 0.89, 1.04, 1.08, 0.94, 0.82],
    defaultTariffPerKwh: 8.5,
    exportTariffRatio: 0.5,
    installCostPerKw: 52000,
    batteryCostPerKwh: 21500,
    defaultSubsidyPercent: 22,
    gridCo2KgPerKwh: 0.71,
    typicalOutageHours: 4,
  },
  {
    id: 'hyderabad_in',
    name: 'Hyderabad',
    regionLabel: 'Telangana, India',
    samplePinCode: '500001',
    currency: 'INR',
    peakSunHours: 5.4,
    monthlyIrradianceIndex: [1.02, 1.14, 1.25, 1.22, 1.12, 0.84, 0.75, 0.80, 0.90, 0.98, 1.00, 0.98],
    defaultTariffPerKwh: 8.6,
    exportTariffRatio: 0.45,
    installCostPerKw: 53000,
    batteryCostPerKwh: 21500,
    defaultSubsidyPercent: 20,
    gridCo2KgPerKwh: 0.71,
    typicalOutageHours: 3,
  },
  {
    id: 'austin_tx',
    name: 'Austin, TX',
    regionLabel: 'Texas, USA',
    samplePinCode: '78701',
    currency: 'USD',
    peakSunHours: 5.3,
    monthlyIrradianceIndex: [0.76, 0.88, 1.03, 1.11, 1.16, 1.26, 1.28, 1.22, 1.08, 0.96, 0.81, 0.71],
    defaultTariffPerKwh: 0.15,
    exportTariffRatio: 0.65,
    installCostPerKw: 2850,
    batteryCostPerKwh: 850,
    defaultSubsidyPercent: 30,
    gridCo2KgPerKwh: 0.39,
    typicalOutageHours: 4,
  },
  {
    id: 'san_diego_ca',
    name: 'San Diego, CA',
    regionLabel: 'California, USA',
    samplePinCode: '92101',
    currency: 'USD',
    peakSunHours: 5.7,
    monthlyIrradianceIndex: [0.75, 0.87, 1.02, 1.14, 1.18, 1.24, 1.25, 1.21, 1.09, 0.95, 0.81, 0.73],
    defaultTariffPerKwh: 0.36,
    exportTariffRatio: 0.35,
    installCostPerKw: 3100,
    batteryCostPerKwh: 900,
    defaultSubsidyPercent: 30,
    gridCo2KgPerKwh: 0.24,
    typicalOutageHours: 4,
  },
  {
    id: 'berlin_de',
    name: 'Berlin',
    regionLabel: 'Germany',
    samplePinCode: '10115',
    currency: 'EUR',
    peakSunHours: 3.1,
    monthlyIrradianceIndex: [0.32, 0.54, 0.92, 1.32, 1.56, 1.62, 1.54, 1.38, 1.04, 0.64, 0.34, 0.24],
    defaultTariffPerKwh: 0.38,
    exportTariffRatio: 0.22,
    installCostPerKw: 1550,
    batteryCostPerKwh: 580,
    defaultSubsidyPercent: 19,
    gridCo2KgPerKwh: 0.35,
    typicalOutageHours: 2,
  },
  {
    id: 'sydney_au',
    name: 'Sydney',
    regionLabel: 'NSW, Australia',
    samplePinCode: '2000',
    currency: 'AUD',
    peakSunHours: 4.7,
    monthlyIrradianceIndex: [1.24, 1.14, 1.02, 0.88, 0.74, 0.66, 0.71, 0.86, 1.02, 1.16, 1.22, 1.28],
    defaultTariffPerKwh: 0.34,
    exportTariffRatio: 0.25,
    installCostPerKw: 1350,
    batteryCostPerKwh: 760,
    defaultSubsidyPercent: 22,
    gridCo2KgPerKwh: 0.62,
    typicalOutageHours: 3,
  },
];

export const APPLIANCE_CATALOG: ApplianceDefinition[] = [
  {
    id: 'led_lights',
    name: 'LED Lights',
    category: 'essential',
    watts: 15,
    surgeMultiplier: 1.0,
    defaultDutyCycle: 0.85,
    defaultSelected: true,
  },
  {
    id: 'ceiling_fans',
    name: 'Ceiling Fans',
    category: 'essential',
    watts: 65,
    surgeMultiplier: 1.3,
    defaultDutyCycle: 0.85,
    defaultSelected: true,
  },
  {
    id: 'router',
    name: 'Wi-Fi Router & Modem',
    category: 'essential',
    watts: 18,
    surgeMultiplier: 1.0,
    defaultDutyCycle: 1.0,
    defaultSelected: true,
  },
  {
    id: 'laptops',
    name: 'Laptop & Workstation',
    category: 'essential',
    watts: 85,
    surgeMultiplier: 1.1,
    defaultDutyCycle: 0.75,
    defaultSelected: true,
  },
  {
    id: 'refrigerator',
    name: 'Refrigerator (Inverter)',
    category: 'essential',
    watts: 160,
    surgeMultiplier: 2.5,
    defaultDutyCycle: 0.45,
    defaultSelected: true,
  },
  {
    id: 'tv_media',
    name: 'TV & Entertainment',
    category: 'comfort',
    watts: 110,
    surgeMultiplier: 1.1,
    defaultDutyCycle: 0.5,
    defaultSelected: false,
  },
  {
    id: 'water_pump',
    name: 'Water Pump (0.5 HP)',
    category: 'heavy',
    watts: 450,
    surgeMultiplier: 3.0,
    defaultDutyCycle: 0.15,
    defaultSelected: false,
  },
  {
    id: 'ac_unit',
    name: '1.5-Ton Inverter AC',
    category: 'heavy',
    watts: 1350,
    surgeMultiplier: 1.8,
    defaultDutyCycle: 0.6,
    defaultSelected: false,
  },
  {
    id: 'other_essential',
    name: 'Other Essential Appliance',
    category: 'essential',
    watts: 100,
    surgeMultiplier: 1.2,
    defaultDutyCycle: 0.6,
    defaultSelected: false,
  },
];

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; code: CurrencyCode; locale: string }
> = {
  INR: { symbol: '₹', code: 'INR', locale: 'en-IN' },
  USD: { symbol: '$', code: 'USD', locale: 'en-US' },
  EUR: { symbol: '€', code: 'EUR', locale: 'de-DE' },
  AUD: { symbol: 'A$', code: 'AUD', locale: 'en-AU' },
};

export function getPresetById(locationId: string): LocationPreset {
  return LOCATION_PRESETS.find((p) => p.id === locationId) ?? LOCATION_PRESETS[0];
}

export function createDefaultHouseholdInput(locationId = 'bengaluru_in'): HouseholdInput {
  const preset = getPresetById(locationId);
  const isIndia = preset.currency === 'INR';
  const defaultMonthlyKwh = isIndia ? 540 : 760;
  const defaultMonthlyBill = Math.round(defaultMonthlyKwh * preset.defaultTariffPerKwh);

  return {
    locationId: preset.id,
    customLocationName: `${preset.name}, ${preset.regionLabel}`,
    pinCode: preset.samplePinCode,
    currency: preset.currency,
    peakSunHours: preset.peakSunHours,
    monthlyKwh: defaultMonthlyKwh,
    monthlyBill: defaultMonthlyBill,
    tariffPerKwh: preset.defaultTariffPerKwh,
    roofAreaSqFt: 600,
    areaUnit: 'sqft',
    roofType: 'rcc_flat',
    shadingLevel: 'light',
    roofOrientation: 'south',
    subsidyPercent: preset.defaultSubsidyPercent,
    targetOffsetPercent: 95,
    netMeteringEnabled: true,
    installCostPerKw: preset.installCostPerKw,
    batteryCostPerKwh: preset.batteryCostPerKwh,
    annualTariffEscalationPct: 4.0,
    panelDegradationPct: 0.5,
    annualMaintenanceCost: isIndia ? 2500 : 140,
    includeBatteryReplacementYear12: true,
  };
}

export function createDefaultBackupInput(outageHours = 4): BackupInput {
  return {
    outageHoursPerDay: outageHours,
    daysOfAutonomy: 1,
    simultaneityFactor: 0.85,
    appliances: APPLIANCE_CATALOG.map((item) => ({
      id: item.id,
      selected: item.defaultSelected,
      quantity: item.id === 'led_lights' ? 6 : item.id === 'ceiling_fans' ? 3 : 1,
      dutyCycle: item.defaultDutyCycle,
    })),
  };
}
