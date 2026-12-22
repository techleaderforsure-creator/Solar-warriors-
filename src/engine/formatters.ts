import { CurrencyCode } from '../types/solar';
import { CURRENCY_CONFIG } from './solarCatalog';

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.USD;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    return `${cfg.symbol}${Math.round(amount).toLocaleString()}`;
  }
}

export function formatTariff(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.USD;
  return `${cfg.symbol}${amount.toFixed(2)}/kWh`;
}

export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function sqftToSqm(sqft: number): number {
  return Math.round(sqft * 0.092903);
}

export function sqmToSqft(sqm: number): number {
  return Math.round(sqm / 0.092903);
}
