import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { formatUsageCost, USD_TO_IDR_RATE } from "@/shared/utils/currency.js";

let tempDir;
let db;

beforeEach(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ihome-key-usage-"));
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

describe("Per-API-key usage summary (requests & cost)", () => {
  it("aggregates totalRequests and totalCost per API key and ignores unkeyed requests", async () => {
    const keyA = await db.createApiKey("Key Alpha", "machine-1");
    const keyB = await db.createApiKey("Key Beta", "machine-1");

    await db.updatePricing({ openai: { "gpt-4o": { input: 2.5, output: 10 } } });

    await db.saveRequestUsage({
      provider: "openai",
      model: "gpt-4o",
      connectionId: "conn-1",
      apiKey: keyA.key,
      tokens: { prompt_tokens: 100000, completion_tokens: 50000 },
      endpoint: "/v1/chat/completions",
      status: "ok",
    });

    await db.saveRequestUsage({
      provider: "openai",
      model: "gpt-4o",
      connectionId: "conn-1",
      apiKey: keyA.key,
      tokens: { prompt_tokens: 200000, completion_tokens: 50000 },
      endpoint: "/v1/chat/completions",
      status: "ok",
    });

    // Unkeyed local request should not be attributed to any API key
    await db.saveRequestUsage({
      provider: "openai",
      model: "gpt-4o",
      connectionId: "conn-1",
      apiKey: null,
      tokens: { prompt_tokens: 500000, completion_tokens: 500000 },
      endpoint: "/v1/chat/completions",
      status: "ok",
    });

    const summaryMap = await db.getApiKeysUsageSummary();
    const usageA = summaryMap.get(keyA.key);
    const usageB = summaryMap.get(keyB.key);

    expect(usageA).toBeDefined();
    expect(usageA.totalRequests).toBe(2);
    expect(usageA.totalCost).toBeGreaterThan(0);
    expect(usageB).toBeUndefined();

    const singleA = await db.getApiKeyUsageSummary(keyA.key);
    expect(singleA).toEqual(usageA);

    const singleB = await db.getApiKeyUsageSummary(keyB.key);
    expect(singleB).toEqual({ totalRequests: 0, totalCost: 0 });
  });

  it("exposes usage on GET /api/keys and GET /api/keys/[id]", async () => {
    const keyUsed = await db.createApiKey("Production", "machine-2");
    const keyUnused = await db.createApiKey("Staging", "machine-2");

    await db.updatePricing({ openai: { "gpt-4o": { input: 10, output: 20 } } });
    await db.saveRequestUsage({
      provider: "openai",
      model: "gpt-4o",
      connectionId: "conn-1",
      apiKey: keyUsed.key,
      tokens: { prompt_tokens: 1000000, completion_tokens: 0 }, // $10 USD
      endpoint: "/v1/chat/completions",
      status: "ok",
    });

    const { GET: listKeys } = await import("@/app/api/keys/route.js");
    const listRes = await listKeys();
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();

    const usedEntry = listData.keys.find((k) => k.id === keyUsed.id);
    const unusedEntry = listData.keys.find((k) => k.id === keyUnused.id);

    expect(usedEntry.usage.totalRequests).toBe(1);
    expect(usedEntry.usage.totalCost).toBeCloseTo(10, 6);
    expect(unusedEntry.usage).toEqual({ totalRequests: 0, totalCost: 0 });

    const { GET: getSingleKey } = await import("@/app/api/keys/[id]/route.js");
    const singleRes = await getSingleKey(new Request("http://localhost/api/keys/" + keyUsed.id), {
      params: Promise.resolve({ id: keyUsed.id }),
    });
    expect(singleRes.status).toBe(200);
    const singleData = await singleRes.json();
    expect(singleData.key.usage.totalRequests).toBe(1);
    expect(singleData.key.usage.totalCost).toBeCloseTo(10, 6);
  });

  it("generates created API keys with ihome- prefix and validates them", async () => {
    const { parseApiKey, verifyApiKeyCrc, isNewFormatKey } = await import("@/shared/utils/apiKey.js");
    const created = await db.createApiKey("Prefixed Key", "abcdef1234567890");
    expect(created.key.startsWith("ihome-")).toBe(true);
    expect(parseApiKey(created.key)).toMatchObject({
      machineId: "abcdef1234567890",
      isNewFormat: true,
    });
    expect(verifyApiKeyCrc(created.key)).toBe(true);
    expect(isNewFormatKey(created.key)).toBe(true);
  });

  it("formats per-key cost in Rupiah and integrates KeyUsageStatus in EndpointPageClient", () => {
    const idrFormatted = formatUsageCost(2, "IDR");
    const expectedRp = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(2 * USD_TO_IDR_RATE);
    expect(idrFormatted.primary).toBe(`Rp ${expectedRp}`);

    const componentSrc = fs.readFileSync(
      new URL("../../src/app/(dashboard)/dashboard/endpoint/components/KeyUsageStatus.js", import.meta.url),
      "utf-8"
    );
    expect(componentSrc).toContain('formatUsageCost(totalCost, "IDR")');
    expect(componentSrc).toContain("Total Requests");

    const pageSrc = fs.readFileSync(
      new URL("../../src/app/(dashboard)/dashboard/endpoint/EndpointPageClient.js", import.meta.url),
      "utf-8"
    );
    expect(pageSrc).toContain("KeyUsageStatus");
    expect(pageSrc).toContain("<KeyUsageStatus usage={key.usage} />");
  });
});
