// Shared currency conversion & formatting utilities for Usage analytics
// Default currency is IDR (Rupiah), with optional USD toggle.

// OLD: export const USD_TO_IDR_RATE = 16500;
export const USD_TO_IDR_RATE = 18000;
export const DEFAULT_USAGE_CURRENCY = "IDR";
export const USAGE_CURRENCY_STORAGE_KEY = "iHome-Router.usageCurrency";

const idrWholeFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

const idrSubUnitFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function usdToIdr(usdAmount) {
  return (Number(usdAmount) || 0) * USD_TO_IDR_RATE;
}

export function usdToIdrRounded(usdAmount, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(usdToIdr(usdAmount) * factor) / factor;
}

export function idrToUsd(idrAmount) {
  const n = Number(idrAmount);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n / USD_TO_IDR_RATE;
}

export function formatUsd(usdAmount, decimals = 2) {
  return `$${(Number(usdAmount) || 0).toFixed(decimals)}`;
}

export function formatIdr(usdAmount) {
  const idr = usdToIdr(usdAmount);
  if (idr > 0 && idr < 1) {
    return `Rp ${idrSubUnitFormatter.format(idr)}`;
  }
  return `Rp ${idrWholeFormatter.format(Math.round(idr))}`;
}

export function formatIdrCompact(usdAmount) {
  const idr = usdToIdr(usdAmount);
  if (idr >= 1_000_000_000) return `Rp ${(idr / 1_000_000_000).toFixed(1).replace(".", ",")}M`;
  if (idr >= 1_000_000) return `Rp ${(idr / 1_000_000).toFixed(1).replace(".", ",")}jt`;
  if (idr >= 1_000) return `Rp ${Math.round(idr / 1_000)}rb`;
  return `Rp ${Math.round(idr)}`;
}

export function formatUsageCost(usdAmount, currency = DEFAULT_USAGE_CURRENCY, { decimals = 2, compact = false } = {}) {
  const idrText = compact ? formatIdrCompact(usdAmount) : formatIdr(usdAmount);
  const usdText = formatUsd(usdAmount, decimals);
  if (currency === "USD") {
    return { primary: usdText, secondary: idrText };
  }
  return { primary: idrText, secondary: usdText };
}
