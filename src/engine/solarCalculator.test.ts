import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBackupRequirements,
  calculateCostAndSavings,
  calculateSolarPotential,
  generateSystemOptions,
} from './solarCalculator';
import {
  createDefaultBackupInput,
  createDefaultHouseholdInput,
} from './solarCatalog';

test('calculates realistic solar potential for Bengaluru default household', () => {
  const input = createDefaultHouseholdInput('bengaluru_in');
  const solar = calculateSolarPotential(input);

  assert.ok(solar.recommendedKw > 3 && solar.recommendedKw < 8, 'expected 3-8 kW system');
  assert.equal(solar.monthlyProfile.length, 12);
  assert.ok(solar.annualGenerationKwh > 5000);
  assert.ok(solar.dailyGenerationKwh > 14);
  assert.equal(solar.isRoofConstrained, false);
});

test('caps solar capacity when rooftop area is small', () => {
  const input = createDefaultHouseholdInput('austin_tx');
  input.monthlyKwh = 1600;
  input.roofAreaSqFt = 220;

  const solar = calculateSolarPotential(input);
  assert.equal(solar.isRoofConstrained, true);
  assert.equal(solar.recommendedPanels, solar.maxPanelsByRoof);
  assert.equal(solar.recommendedKw, solar.roofMaxKw);
  assert.ok(solar.offsetPercent < 80);
});

test('handles zero consumption and zero roof area without NaN or Infinity', () => {
  const input = createDefaultHouseholdInput('bengaluru_in');
  input.monthlyKwh = 0;
  input.roofAreaSqFt = 0;

  const solar = calculateSolarPotential(input);
  assert.equal(solar.recommendedKw, 0);
  assert.equal(solar.annualGenerationKwh, 0);
  assert.equal(solar.offsetPercent, 0);

  const financials = calculateCostAndSavings(input, solar);
  assert.equal(financials.netInstallCost, 0);
  assert.equal(financials.simplePaybackYears, null);
  assert.equal(financials.cashflowSeries.length, 25);
});

test('computes 3-way cumulative electricity cost comparison over 25 years', () => {
  const input = createDefaultHouseholdInput('bengaluru_in');
  const solar = calculateSolarPotential(input);
  const financials = calculateCostAndSavings(input, solar);

  assert.equal(financials.cashflowSeries.length, 25);
  assert.ok(financials.sizeTiers.length >= 3);
  const yr25 = financials.cashflowSeries[24];
  assert.ok(yr25.costNoSolarCumulative > yr25.costSolarOnlyCumulative);
  assert.ok(yr25.costNoSolarCumulative > yr25.costSolarBatteryCumulative);
  assert.ok(
    financials.simplePaybackYears !== null &&
      financials.simplePaybackYears > 2 &&
      financials.simplePaybackYears < 10
  );
});

test('backup advisor accounts for custom wattage override, Wh energy, and capacity range', () => {
  const household = createDefaultHouseholdInput('bengaluru_in');
  const backupInput = createDefaultBackupInput(5);
  backupInput.appliances[0].wattsOverride = 25;
  const backup = calculateBackupRequirements(household, backupInput);

  assert.ok(backup.connectedLoadW > 0);
  assert.ok(backup.requiredEnergyWh > 0);
  assert.ok(backup.batteryRangeMaxKwh >= backup.batteryRangeMinKwh);
  assert.ok(backup.peakSurgeW >= backup.runningLoadW);
  assert.ok(backup.recommendedBatteryKwh >= backup.totalAutonomyEnergyKwh);
  assert.ok(backup.recommendedInverterKw >= 2.0);
});

test('generates three distinct comparable system tiers with ranges and criteria', () => {
  const household = createDefaultHouseholdInput('bengaluru_in');
  const solar = calculateSolarPotential(household);
  const backupInput = createDefaultBackupInput(4);
  const backup = calculateBackupRequirements(household, backupInput);
  const options = generateSystemOptions(household, solar, backup, backupInput.outageHoursPerDay);

  assert.equal(options.length, 3);
  assert.equal(options[0].id, 'solar_only');
  assert.equal(options[0].batteryKwh, 0);
  assert.ok(options[0].costRangeLow < options[0].costRangeHigh);
  assert.ok(options[1].criteriaSummary.length > 10);
  assert.ok(options[1].netCost < options[2].netCost);
});
