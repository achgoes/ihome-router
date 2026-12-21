import { getAdapter } from "../driver.js";
import { parseJson, stringifyJson } from "../helpers/jsonCol.js";
import { makeKv } from "../helpers/kvStore.js";

const pricingKv = makeKv("pricing");
const CACHE_TTL_MS = 5000;

let cache = { value: null, expiresAt: 0 };

function invalidate() {
  cache = { value: null, expiresAt: 0 };
}

async function getUserPricing() {
  return await pricingKv.getAll();
}

export async function getPricing() {
  const now = Date.now();
  if (cache.value && cache.expiresAt > now) return cache.value;

  const userPricing = await getUserPricing();
  const { PROVIDER_PRICING } = await import("open-sse/providers/pricing.js");
  const merged = {};

  for (const [provider, models] of Object.entries(PROVIDER_PRICING)) {
    merged[provider] = { ...models };
    if (userPricing[provider]) {
      for (const [model, pricing] of Object.entries(userPricing[provider])) {
        merged[provider][model] = merged[provider][model]
          ? { ...merged[provider][model], ...pricing }
          : pricing;
      }
    }
  }

  for (const [provider, models] of Object.entries(userPricing)) {
    if (!merged[provider]) {
      merged[provider] = { ...models };
    } else {
      for (const [model, pricing] of Object.entries(models)) {
        if (!merged[provider][model]) merged[provider][model] = pricing;
      }
    }
  }

  cache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

const PRICING_FIELDS = ["input", "output", "cached", "reasoning", "cache_creation"];

function sanitizePricingEntry(entry) {
  if (!entry || typeof entry !== "object") return {};
  const clean = {};
  for (const field of PRICING_FIELDS) {
    const val = entry[field];
    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
      clean[field] = val;
    }
  }
  return clean;
}

export async function getDefaultPricingForModel(provider, model) {
  if (!model) return null;
  const { getPricingForModel: resolveConst, PROVIDER_PRICING, isFreeModel } = await import("open-sse/providers/pricing.js");
  // A hand-written gateway price and a free namespace stay authoritative; next
  // comes the list price synced daily from models.dev, so a price change upstream
  // needs no code change; the static tables remain the fallback.
  if (provider && PROVIDER_PRICING[provider]?.[model]) return PROVIDER_PRICING[provider][model];
  if (!isFreeModel(model)) {
    const { getCatalogPricing } = await import("open-sse/providers/catalogOverride.js");
    const synced = getCatalogPricing(provider, model);
    if (synced) return synced;
  }
  return resolveConst(provider, model);
}

// OLD: export async function getPricingForModel(provider, model) {
// OLD:   if (!model) return null;
// OLD:   const userPricing = await getUserPricing();
// OLD:   if (provider && userPricing[provider]?.[model]) return userPricing[provider][model];
// OLD:   ...
// OLD: }
export async function getPricingForModel(provider, model) {
  if (!model) return null;
  const [userPricing, baseDefault] = await Promise.all([
    getUserPricing(),
    getDefaultPricingForModel(provider, model),
  ]);
  const customRaw = provider ? userPricing[provider]?.[model] : null;
  const custom = sanitizePricingEntry(customRaw);
  const hasCustom = Object.keys(custom).length > 0;

  if (!hasCustom) return baseDefault;
  if (!baseDefault) {
    return {
      input: 0,
      output: 0,
      cached: 0,
      reasoning: 0,
      cache_creation: 0,
      ...custom,
    };
  }
  return {
    ...baseDefault,
    ...custom,
  };
}

/**
 * Resolve default, custom override, and effective rates (USD/1M tokens) for a list of models.
 */
export async function getModelsPricingSnapshot(items = []) {
  const userPricing = await getUserPricing();
  const snapshot = {};
  for (const item of items) {
    const provider = item?.provider;
    const model = item?.model;
    if (!provider || !model) continue;
    const key = `${provider}::${model}`;
    const baseDefault = await getDefaultPricingForModel(provider, model);
    const custom = sanitizePricingEntry(userPricing[provider]?.[model]);
    const hasCustom = Object.keys(custom).length > 0;
    const defaultRates = {
      input: Number(baseDefault?.input) || 0,
      output: Number(baseDefault?.output) || 0,
      cached: Number(baseDefault?.cached ?? baseDefault?.input) || 0,
      cache_creation: Number(baseDefault?.cache_creation ?? baseDefault?.input) || 0,
      reasoning: Number(baseDefault?.reasoning ?? baseDefault?.output) || 0,
    };
    const effectiveRates = hasCustom
      ? { ...defaultRates, ...custom }
      : defaultRates;

    snapshot[key] = {
      provider,
      model,
      hasDefault: Boolean(baseDefault),
      hasCustom,
      defaultRates,
      customRates: custom,
      effectiveRates,
    };
  }
  return snapshot;
}

// Atomic merge inside transaction (per-provider read-modify-write)
export async function updatePricing(pricingData) {
  const db = await getAdapter();
  db.transaction(() => {
    for (const [provider, models] of Object.entries(pricingData)) {
      const row = db.get(`SELECT value FROM kv WHERE scope = 'pricing' AND key = ?`, [provider]);
      const current = row ? (parseJson(row.value, {}) || {}) : {};
      const merged = { ...current };
      for (const [model, pricing] of Object.entries(models)) {
        // OLD: merged[model] = pricing;
        const clean = sanitizePricingEntry(pricing);
        if (Object.keys(clean).length === 0) {
          delete merged[model];
        } else {
          merged[model] = clean;
        }
      }
      if (Object.keys(merged).length === 0) {
        db.run(`DELETE FROM kv WHERE scope = 'pricing' AND key = ?`, [provider]);
      } else {
        db.run(
          `INSERT INTO kv(scope, key, value) VALUES('pricing', ?, ?) ON CONFLICT(scope, key) DO UPDATE SET value = excluded.value`,
          [provider, stringifyJson(merged)]
        );
      }
    }
  });
  invalidate();
  return await getUserPricing();
}

export async function resetPricing(provider, model) {
  if (!provider) return await getUserPricing();
  const db = await getAdapter();
  db.transaction(() => {
    if (!model) {
      db.run(`DELETE FROM kv WHERE scope = 'pricing' AND key = ?`, [provider]);
      return;
    }
    const row = db.get(`SELECT value FROM kv WHERE scope = 'pricing' AND key = ?`, [provider]);
    const current = row ? (parseJson(row.value, {}) || {}) : {};
    delete current[model];
    if (Object.keys(current).length === 0) {
      db.run(`DELETE FROM kv WHERE scope = 'pricing' AND key = ?`, [provider]);
    } else {
      db.run(
        `INSERT INTO kv(scope, key, value) VALUES('pricing', ?, ?) ON CONFLICT(scope, key) DO UPDATE SET value = excluded.value`,
        [provider, stringifyJson(current)]
      );
    }
  });
  invalidate();
  return await getUserPricing();
}

export async function resetAllPricing() {
  await pricingKv.clear();
  invalidate();
  return {};
}
