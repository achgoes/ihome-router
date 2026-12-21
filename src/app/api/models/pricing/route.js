import { NextResponse } from "next/server";
import { getModelsPricingSnapshot, updatePricing, resetPricing } from "@/lib/localDb.js";
import { USD_TO_IDR_RATE, idrToUsd } from "@/shared/utils/currency.js";

export const dynamic = "force-dynamic";

const EDITABLE_FIELDS = ["input", "output", "cache_creation", "cached"];

function parseModelRates(rates, unit) {
  if (!rates || typeof rates !== "object" || Array.isArray(rates)) {
    return { error: "rates must be an object" };
  }
  const out = {};
  for (const field of EDITABLE_FIELDS) {
    const raw = rates[field];
    if (raw === null || raw === undefined || raw === "") continue;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      return { error: `Invalid non-negative rate for ${field}` };
    }
    out[field] = unit === "USD" ? num : idrToUsd(num);
  }
  return { value: out };
}

// POST /api/models/pricing - Resolve default + custom + effective rates for listed models
export async function POST(request) {
  try {
    const body = await request.json();
    const models = Array.isArray(body?.models) ? body.models : [];
    const validModels = models.filter(
      (item) => item && typeof item.provider === "string" && item.provider.trim() && typeof item.model === "string" && item.model.trim()
    );
    const pricing = await getModelsPricingSnapshot(validModels);
    return NextResponse.json({ pricing, usdToIdrRate: USD_TO_IDR_RATE });
  } catch (error) {
    console.error("Error resolving model pricing:", error);
    return NextResponse.json({ error: "Failed to resolve model pricing" }, { status: 500 });
  }
}

// PATCH /api/models/pricing - Save per-model token rates (defaults to IDR per 1M tokens)
export async function PATCH(request) {
  try {
    const body = await request.json();
    const unit = body?.unit === "USD" ? "USD" : "IDR";
    const items = Array.isArray(body?.items)
      ? body.items
      : body?.provider && body?.model
      ? [{ provider: body.provider, model: body.model, rates: body.rates }]
      : null;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "provider, model, and rates are required" }, { status: 400 });
    }

    const patchPayload = {};
    const snapshotTargets = [];

    for (const item of items) {
      const provider = typeof item?.provider === "string" ? item.provider.trim() : "";
      const model = typeof item?.model === "string" ? item.model.trim() : "";
      if (!provider || !model) {
        return NextResponse.json({ error: "Each item must include provider and model" }, { status: 400 });
      }
      const parsed = parseModelRates(item.rates, unit);
      if (parsed.error) {
        return NextResponse.json({ error: `${provider}/${model}: ${parsed.error}` }, { status: 400 });
      }
      if (!patchPayload[provider]) patchPayload[provider] = {};
      patchPayload[provider][model] = parsed.value;
      snapshotTargets.push({ provider, model });
    }

    await updatePricing(patchPayload);
    const pricing = await getModelsPricingSnapshot(snapshotTargets);
    return NextResponse.json({ pricing, usdToIdrRate: USD_TO_IDR_RATE });
  } catch (error) {
    console.error("Error updating model pricing:", error);
    return NextResponse.json({ error: "Failed to update model pricing" }, { status: 500 });
  }
}

// DELETE /api/models/pricing?provider=xxx&model=yyy - Reset a model's custom pricing to defaults
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const provider = (searchParams.get("provider") || "").trim();
    const model = (searchParams.get("model") || "").trim();
    if (!provider || !model) {
      return NextResponse.json({ error: "provider and model query parameters are required" }, { status: 400 });
    }
    await resetPricing(provider, model);
    const pricing = await getModelsPricingSnapshot([{ provider, model }]);
    return NextResponse.json({ pricing, usdToIdrRate: USD_TO_IDR_RATE });
  } catch (error) {
    console.error("Error resetting model pricing:", error);
    return NextResponse.json({ error: "Failed to reset model pricing" }, { status: 500 });
  }
}
