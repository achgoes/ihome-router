import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { USD_TO_IDR_RATE } from "@/shared/utils/currency.js";

let tempDir;
let db;

beforeEach(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ihome-models-pricing-"));
  process.env.DATA_DIR = tempDir;
  vi.resetModules();
  db = await import("@/lib/db/index.js");
  await db.initDb();
});

afterEach(() => {
  delete process.env.DATA_DIR;
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup locks on Windows
  }
});

describe("Per-model Rupiah pricing & historical preservation", () => {
  it("merges partial custom fields in IDR with built-in defaults", async () => {
    const { PATCH, DELETE } = await import("@/app/api/models/pricing/route.js");

    // gpt-4o defaults: input=2.5, output=10, cached=1.25, cache_creation=2.5
    // Set ONLY input = Rp 33.000 ($2.00/1M), leave output/cache_creation/cached empty
    const patchReq = new Request("http://localhost/api/models/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "openai",
        model: "gpt-4o",
        unit: "IDR",
        rates: { input: 2 * USD_TO_IDR_RATE, output: null, cache_creation: null, cached: null },
      }),
    });
    const patchRes = await PATCH(patchReq);
    expect(patchRes.status).toBe(200);

    const effective = await db.getPricingForModel("openai", "gpt-4o");
    expect(effective.input).toBeCloseTo(2, 6);
    expect(effective.output).toBeCloseTo(10, 6);
    expect(effective.cached).toBeCloseTo(1.25, 6);
    expect(effective.cache_creation).toBeCloseTo(2.5, 6);

    // Resetting reverts input back to default 2.5
    const delRes = await DELETE(new Request("http://localhost/api/models/pricing?provider=openai&model=gpt-4o", { method: "DELETE" }));
    expect(delRes.status).toBe(200);
    const reverted = await db.getPricingForModel("openai", "gpt-4o");
    expect(reverted.input).toBeCloseTo(2.5, 6);
  });

  it("preserves historical usage cost when model rates are updated later", async () => {
    const { PATCH } = await import("@/app/api/models/pricing/route.js");
    const apiKey = await db.createApiKey("Test Key", "abcdef1234567890");

    // Set custom rate #1: 1 USD input, 2 USD output in IDR
    await PATCH(new Request("http://localhost/api/models/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "openai",
        model: "custom-model-x",
        unit: "IDR",
        rates: { input: 1 * USD_TO_IDR_RATE, output: 2 * USD_TO_IDR_RATE, cache_creation: 0, cached: 0 },
      }),
    }));

    // Request #1: 1M input + 500k output + 500k cached (Rp 0 explicit!) = $1 + $1 + $0 = $2
    await db.saveRequestUsage({
      provider: "openai",
      model: "custom-model-x",
      connectionId: "conn-1",
      apiKey: apiKey.key,
      tokens: { prompt_tokens: 1_500_000, cached_tokens: 500_000, completion_tokens: 500_000 },
      endpoint: "/v1/chat/completions",
      status: "ok",
    });

    // Update rate #2: 3 USD input, 4 USD output, 1 USD cache_creation, 0.5 USD cached in IDR
    await PATCH(new Request("http://localhost/api/models/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "openai",
        model: "custom-model-x",
        unit: "IDR",
        rates: {
          input: 3 * USD_TO_IDR_RATE,
          output: 4 * USD_TO_IDR_RATE,
          cache_creation: 1 * USD_TO_IDR_RATE,
          cached: 0.5 * USD_TO_IDR_RATE,
        },
      }),
    }));

    // Request #2: 1M non-cached input ($3) + 500k cached ($0.25) + 500k output ($2) = $5.25
    await db.saveRequestUsage({
      provider: "openai",
      model: "custom-model-x",
      connectionId: "conn-1",
      apiKey: apiKey.key,
      tokens: { prompt_tokens: 1_500_000, cached_tokens: 500_000, completion_tokens: 500_000 },
      endpoint: "/v1/chat/completions",
      status: "ok",
    });

    const stats = await db.getUsageStats("all");
    expect(stats.totalCost).toBeCloseTo(2 + 5.25, 6);

    const keyUsage = await db.getApiKeyUsageSummary(apiKey.key);
    expect(keyUsage.totalRequests).toBe(2);
    expect(keyUsage.totalCost).toBeCloseTo(2 + 5.25, 6);
  });
});
