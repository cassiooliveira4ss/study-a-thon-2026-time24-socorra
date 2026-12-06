import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const SUPPRESSED_LABEL = '<10 (suprimido LGPD)';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function isSuppressedValue(
  value: number | null | undefined,
  suppressedFlag?: boolean
): boolean {
  return Boolean(suppressedFlag) || value === null || value === undefined || Number.isNaN(value);
}

export function formatInteger(
  value: number | null | undefined,
  suppressedFlag?: boolean
): string {
  if (isSuppressedValue(value, suppressedFlag)) {
    return SUPPRESSED_LABEL;
  }
  return Math.round(value as number).toLocaleString('pt-BR');
}

export function formatDecimal(
  value: number | null | undefined,
  decimals = 1,
  suppressedFlag?: boolean
): string {
  if (isSuppressedValue(value, suppressedFlag)) {
    return SUPPRESSED_LABEL;
  }
  return (value as number).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercent(
  value: number | null | undefined,
  decimals = 1,
  suppressedFlag?: boolean
): string {
  if (isSuppressedValue(value, suppressedFlag)) {
    return SUPPRESSED_LABEL;
  }
  return `${formatDecimal(value, decimals)}%`;
}

export function formatPP(
  value: number | null | undefined,
  decimals = 1,
  includeSign = false
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return SUPPRESSED_LABEL;
  }
  const sign = includeSign && value > 0 ? '+' : '';
  return `${sign}${formatDecimal(value, decimals)} pp`;
}

export function formatBrl(
  value: number | null | undefined,
  decimals = 0,
  suppressedFlag?: boolean
): string {
  if (isSuppressedValue(value, suppressedFlag)) {
    return SUPPRESSED_LABEL;
  }
  return `R$ ${(value as number).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatBrlMillions(
  valueMillions: number | null | undefined,
  decimals = 1,
  suppressedFlag?: boolean
): string {
  if (isSuppressedValue(valueMillions, suppressedFlag)) {
    return SUPPRESSED_LABEL;
  }
  const v = valueMillions as number;
  if (Math.abs(v) >= 1000) {
    return `R$ ${formatDecimal(v / 1000, 2)} bi`;
  }
  return `R$ ${formatDecimal(v, decimals)} mi`;
}

export function formatBrlFromReais(reais: number | null | undefined): string {
  if (reais === null || reais === undefined || Number.isNaN(reais)) {
    return SUPPRESSED_LABEL;
  }
  const abs = Math.abs(reais);
  if (abs >= 1_000_000) {
    return formatBrlMillions(reais / 1_000_000, 1);
  }
  if (abs >= 1_000) {
    return `R$ ${formatDecimal(reais / 1_000, 1)} mil`;
  }
  return formatBrl(reais, 0);
}

export function formatRatio(
  value: number | null | undefined,
  decimals = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return formatDecimal(value, decimals);
}

export function formatCI(
  ciLow: number | null | undefined,
  ciHigh: number | null | undefined,
  decimals = 2
): string {
  if (
    ciLow === null ||
    ciLow === undefined ||
    ciHigh === null ||
    ciHigh === undefined ||
    Number.isNaN(ciLow) ||
    Number.isNaN(ciHigh)
  ) {
    return '—';
  }
  return `${formatDecimal(ciLow, decimals)}–${formatDecimal(ciHigh, decimals)}`;
}

export function formatPValue(p: string | number | null | undefined): string {
  if (p === null || p === undefined || p === '') return '—';
  if (typeof p === 'number') {
    if (p < 0.001) return 'p < 0,001';
    return `p = ${formatDecimal(p, 3)}`;
  }
  const trimmed = p.trim();
  const normalized = trimmed.replace(/\./g, ',');
  if (/^p\s*[=<>]/i.test(normalized)) {
    return normalized;
  }
  if (/^[<>]/.test(normalized)) {
    return `p ${normalized}`;
  }
  return `p = ${normalized}`;
}

/**
 * Normalizes a rate that may arrive either as proportion (0..1) or percentage (0..100).
 * Rates > 1.0 are treated as percentages and divided by 100.
 */
export function toProportion(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value > 1 ? value / 100 : value;
}

/**
 * Normalizes a rate to 0..100 percentage scale.
 */
export function toPercentScale(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value <= 1 ? value * 100 : value;
}
