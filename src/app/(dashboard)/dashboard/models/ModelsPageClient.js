"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Card, Button, CardSkeleton, SegmentedControl } from "@/shared/components";
import ProviderIcon from "@/shared/components/ProviderIcon";
import { buildModelGroups, LIVE_CATALOG_PROVIDERS } from "@/shared/utils/selectableModels";
import { USD_TO_IDR_RATE, usdToIdrRounded } from "@/shared/utils/currency";
import { getProviderAlias } from "@/shared/constants/providers";

const RATE_FIELDS = [
  { key: "input", label: "Input Tokens", hint: "Token masuk / cache miss" },
  { key: "output", label: "Output Tokens", hint: "Token keluar" },
  { key: "cache_creation", label: "Cache Write", hint: "Penulisan cache" },
  { key: "cached", label: "Cache Read", hint: "Pembacaan cache (hit)" },
];

const idrFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 2,
});

function formatRp(idrValue) {
  return `Rp ${idrFormatter.format(Number(idrValue) || 0)}`;
}

function modelKey(providerId, modelId) {
  return `${providerId}::${modelId}`;
}

function buildDraftFromSnapshot(entry) {
  const custom = entry?.customRates || {};
  const draft = {};
  for (const { key } of RATE_FIELDS) {
    draft[key] = typeof custom[key] === "number" ? String(usdToIdrRounded(custom[key], 2)) : "";
  }
  return draft;
}

function isDraftEqual(a, b) {
  for (const { key } of RATE_FIELDS) {
    if ((a?.[key] ?? "") !== (b?.[key] ?? "")) return false;
  }
  return true;
}

function parseDraftRates(draft) {
  const rates = {};
  for (const { key, label } of RATE_FIELDS) {
    const raw = String(draft?.[key] ?? "").trim();
    if (raw === "") {
      rates[key] = null;
      continue;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      return { error: `${label} must be 0 or greater` };
    }
    rates[key] = num;
  }
  return { rates };
}

export default function ModelsPageClient() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [groups, setGroups] = useState({});
  const [pricingSnapshot, setPricingSnapshot] = useState({});
  const [drafts, setDrafts] = useState({});
  const [savedDrafts, setSavedDrafts] = useState({});
  const [savingKeys, setSavingKeys] = useState(() => new Set());
  const [savingAll, setSavingAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("all");
  const [filterMode, setFilterMode] = useState("all");
  const [feedback, setFeedback] = useState(null);

  const fetchModelsSnapshot = useCallback(async () => {
    const [providersRes, nodesRes, customRes, aliasRes, disabledRes] = await Promise.all([
      fetch("/api/providers", { cache: "no-store" }),
      fetch("/api/provider-nodes", { cache: "no-store" }),
      fetch("/api/models/custom", { cache: "no-store" }),
      fetch("/api/models/alias", { cache: "no-store" }),
      fetch("/api/models/disabled", { cache: "no-store" }),
    ]);

    const connections = providersRes.ok ? ((await providersRes.json()).connections || []) : [];
    const providerNodes = nodesRes.ok ? ((await nodesRes.json()).nodes || []) : [];
    const customModels = customRes.ok ? ((await customRes.json()).models || []) : [];
    const modelAliases = aliasRes.ok ? ((await aliasRes.json()).aliases || {}) : {};
    const disabledModels = disabledRes.ok ? ((await disabledRes.json()).disabled || {}) : {};

    const activeConnections = connections.filter((c) => c && c.isActive !== false);

    // Fetch live catalogs for providers that expose per-account model lists.
    const liveModels = {};
    const liveTargets = activeConnections.filter(
      (c) => c?.id && LIVE_CATALOG_PROVIDERS.includes(c.provider)
    );
    if (liveTargets.length > 0) {
      const results = await Promise.all(
        liveTargets.map(async (conn) => {
          try {
            const res = await fetch(`/api/providers/${conn.id}/models`, { cache: "no-store" });
            if (!res.ok) return { provider: conn.provider, models: [] };
            const data = await res.json();
            return { provider: conn.provider, models: Array.isArray(data.models) ? data.models : [] };
          } catch {
            return { provider: conn.provider, models: [] };
          }
        })
      );
      const seenPerProvider = {};
      for (const { provider, models } of results) {
        if (!liveModels[provider]) liveModels[provider] = [];
        if (!seenPerProvider[provider]) seenPerProvider[provider] = new Set();
        for (const m of models) {
          if (!m?.id || seenPerProvider[provider].has(m.id)) continue;
          seenPerProvider[provider].add(m.id);
          liveModels[provider].push(m);
        }
      }
    }

    const rawGroups = buildModelGroups({
      connections: activeConnections,
      allConnections: connections,
      modelAliases,
      providerNodes,
      customModels,
      disabledModels,
      liveModels,
    });

    const cleanedGroups = {};
    const pricingTargets = [];

    for (const [providerId, group] of Object.entries(rawGroups)) {
      const realModels = (group.models || []).filter((m) => m && !m.isPlaceholder && m.id);
      if (realModels.length === 0) continue;
      cleanedGroups[providerId] = { ...group, models: realModels };
      for (const m of realModels) {
        pricingTargets.push({ provider: providerId, model: m.id });
      }
    }

    let nextSnapshot = {};
    if (pricingTargets.length > 0) {
      const pricingRes = await fetch("/api/models/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ models: pricingTargets }),
        cache: "no-store",
      });
      if (pricingRes.ok) {
        const pricingData = await pricingRes.json();
        nextSnapshot = pricingData.pricing || {};
      }
    }

    const nextDrafts = {};
    const nextSaved = {};
    for (const { provider, model } of pricingTargets) {
      const k = modelKey(provider, model);
      const d = buildDraftFromSnapshot(nextSnapshot[k]);
      nextDrafts[k] = d;
      nextSaved[k] = { ...d };
    }

    return { cleanedGroups, nextSnapshot, nextDrafts, nextSaved };
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await fetchModelsSnapshot();
      setGroups(data.cleanedGroups);
      setPricingSnapshot(data.nextSnapshot);
      setDrafts(data.nextDrafts);
      setSavedDrafts(data.nextSaved);
    } catch (error) {
      console.error("Failed to load models and pricing:", error);
      setFeedback({ type: "error", message: "Failed to load models or pricing configuration." });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchModelsSnapshot]);

  useEffect(() => {
    let cancelled = false;
    fetchModelsSnapshot()
      .then((data) => {
        if (cancelled) return;
        setGroups(data.cleanedGroups);
        setPricingSnapshot(data.nextSnapshot);
        setDrafts(data.nextDrafts);
        setSavedDrafts(data.nextSaved);
      })
      .catch((error) => {
        console.error("Failed to load models and pricing:", error);
        if (!cancelled) {
          setFeedback({ type: "error", message: "Failed to load models or pricing configuration." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchModelsSnapshot]);

  const providerEntries = useMemo(() => Object.entries(groups), [groups]);

  const stats = useMemo(() => {
    let totalModels = 0;
    let customPriced = 0;
    for (const [providerId, group] of providerEntries) {
      for (const m of group.models) {
        totalModels += 1;
        const snap = pricingSnapshot[modelKey(providerId, m.id)];
        if (snap?.hasCustom) customPriced += 1;
      }
    }
    return {
      totalProviders: providerEntries.length,
      totalModels,
      customPriced,
    };
  }, [providerEntries, pricingSnapshot]);

  const dirtyItems = useMemo(() => {
    const items = [];
    for (const [providerId, group] of providerEntries) {
      for (const m of group.models) {
        const k = modelKey(providerId, m.id);
        if (!isDraftEqual(drafts[k], savedDrafts[k])) {
          items.push({ provider: providerId, model: m.id, key: k });
        }
      }
    }
    return items;
  }, [providerEntries, drafts, savedDrafts]);

  const filteredProviders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return providerEntries
      .filter(([providerId]) => selectedProvider === "all" || providerId === selectedProvider)
      .map(([providerId, group]) => {
        const providerMatch =
          !q ||
          group.name.toLowerCase().includes(q) ||
          providerId.toLowerCase().includes(q) ||
          (group.alias || "").toLowerCase().includes(q);

        const models = group.models.filter((m) => {
          const k = modelKey(providerId, m.id);
          const snap = pricingSnapshot[k];
          if (filterMode === "custom" && !snap?.hasCustom) return false;
          if (!q || providerMatch) return true;
          return (
            m.id.toLowerCase().includes(q) ||
            (m.name || "").toLowerCase().includes(q) ||
            (m.value || "").toLowerCase().includes(q)
          );
        });

        return [providerId, { ...group, models }];
      })
      .filter(([, group]) => group.models.length > 0);
  }, [providerEntries, selectedProvider, searchQuery, filterMode, pricingSnapshot]);

  const handleFieldChange = (key, field, value) => {
    if (value !== "" && !/^\d*([.,]\d*)?$/.test(value)) return;
    const normalized = value.replace(",", ".");
    setFeedback(null);
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || { input: "", output: "", cache_creation: "", cached: "" }),
        [field]: normalized,
      },
    }));
  };

  const applyUpdatedSnapshots = (updatedMap) => {
    setPricingSnapshot((prev) => ({ ...prev, ...updatedMap }));
    setDrafts((prev) => {
      const next = { ...prev };
      for (const [k, snap] of Object.entries(updatedMap)) {
        next[k] = buildDraftFromSnapshot(snap);
      }
      return next;
    });
    setSavedDrafts((prev) => {
      const next = { ...prev };
      for (const [k, snap] of Object.entries(updatedMap)) {
        next[k] = buildDraftFromSnapshot(snap);
      }
      return next;
    });
  };

  const handleSaveModel = async (providerId, modelId) => {
    const k = modelKey(providerId, modelId);
    const parsed = parseDraftRates(drafts[k]);
    if (parsed.error) {
      setFeedback({ type: "error", message: `${modelId}: ${parsed.error}` });
      return;
    }

    setSavingKeys((prev) => new Set(prev).add(k));
    setFeedback(null);
    try {
      const res = await fetch("/api/models/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: providerId,
          model: modelId,
          unit: "IDR",
          rates: parsed.rates,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || `Failed to save pricing for ${modelId}` });
        return;
      }
      applyUpdatedSnapshots(data.pricing || {});
      setFeedback({ type: "success", message: `Saved pricing for ${modelId}.` });
    } catch {
      setFeedback({ type: "error", message: `Failed to save pricing for ${modelId}` });
    } finally {
      setSavingKeys((prev) => {
        const next = new Set(prev);
        next.delete(k);
        return next;
      });
    }
  };

  const handleSaveAll = async () => {
    if (dirtyItems.length === 0 || savingAll) return;
    const payloadItems = [];
    for (const item of dirtyItems) {
      const parsed = parseDraftRates(drafts[item.key]);
      if (parsed.error) {
        setFeedback({ type: "error", message: `${item.model}: ${parsed.error}` });
        return;
      }
      payloadItems.push({ provider: item.provider, model: item.model, rates: parsed.rates });
    }

    setSavingAll(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/models/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unit: "IDR", items: payloadItems }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || "Failed to save changes" });
        return;
      }
      applyUpdatedSnapshots(data.pricing || {});
      setFeedback({ type: "success", message: `Saved pricing for ${payloadItems.length} model(s).` });
    } catch {
      setFeedback({ type: "error", message: "Failed to save changes" });
    } finally {
      setSavingAll(false);
    }
  };

  const handleResetModel = async (providerId, modelId) => {
    const k = modelKey(providerId, modelId);
    setSavingKeys((prev) => new Set(prev).add(k));
    setFeedback(null);
    try {
      const params = new URLSearchParams({ provider: providerId, model: modelId });
      const res = await fetch(`/api/models/pricing?${params.toString()}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || `Failed to reset ${modelId}` });
        return;
      }
      applyUpdatedSnapshots(data.pricing || {});
      setFeedback({ type: "success", message: `Reset ${modelId} to built-in default pricing.` });
    } catch {
      setFeedback({ type: "error", message: `Failed to reset ${modelId}` });
    } finally {
      setSavingKeys((prev) => {
        const next = new Set(prev);
        next.delete(k);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Top Overview & Filter Card */}
      <Card className="lg-pane">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-3 py-1 dark:bg-white/[0.06]">
                <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">dns</span>
                <span>Providers:</span>
                <strong className="text-text-main tabular-nums">{stats.totalProviders}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-3 py-1 dark:bg-white/[0.06]">
                <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">smart_toy</span>
                <span>Models:</span>
                <strong className="text-text-main tabular-nums">{stats.totalModels}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-3 py-1 dark:bg-white/[0.06]">
                <span className="material-symbols-outlined text-[15px] text-warning" aria-hidden="true">payments</span>
                <span>Custom Priced:</span>
                <strong className="text-text-main tabular-nums">{stats.customPriced}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {dirtyItems.length > 0 && (
                <Button
                  size="sm"
                  icon="save"
                  onClick={handleSaveAll}
                  loading={savingAll}
                >
                  Save All ({dirtyItems.length})
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                icon="refresh"
                loading={refreshing}
                onClick={handleRefresh}
              >
                Refresh
              </Button>
            </div>
          </div>

          {/* Info Note */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-black/[0.02] px-3.5 py-2.5 text-xs text-text-muted dark:bg-white/[0.03]">
            <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5" aria-hidden="true">info</span>
            <p>
              All rates are in <strong className="text-text-main">Rupiah (Rp) per 1,000,000 tokens</strong> (1 USD = Rp {idrFormatter.format(USD_TO_IDR_RATE)}).
              Leave any field empty to use the model&apos;s built-in default rate. Updated rates apply to new requests only; previous usage costs remain preserved.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 max-w-sm">
                <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-text-muted" aria-hidden="true">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search model or provider..."
                  aria-label="Search model or provider"
                  className="h-9 w-full rounded-full pl-9 pr-4 text-sm text-text-main lg-inset placeholder-text-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-500/25"
                />
              </div>

              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                aria-label="Filter by provider"
                className="h-9 rounded-full px-3.5 text-sm text-text-main lg-inset focus:outline-none focus:ring-2 focus:ring-brand-500/25"
              >
                <option value="all">All Providers</option>
                {providerEntries.map(([providerId, group]) => (
                  <option key={providerId} value={providerId}>
                    {group.name} ({group.models.length})
                  </option>
                ))}
              </select>
            </div>

            <SegmentedControl
              size="sm"
              ariaLabel="Filter models by pricing status"
              options={[
                { value: "all", label: "All Models" },
                { value: "custom", label: "Custom Only" },
              ]}
              value={filterMode}
              onChange={setFilterMode}
            />
          </div>

          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs ${
                feedback.type === "error"
                  ? "border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400"
                  : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {feedback.type === "error" ? "error" : "check_circle"}
              </span>
              <span>{feedback.message}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Models List Grouped by Provider */}
      {filteredProviders.length === 0 ? (
        <Card className="lg-pane py-12 text-center">
          <div className="inline-flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">smart_toy</span>
          </div>
          <p className="text-sm font-medium text-text-main">
            {stats.totalModels === 0 ? "No models registered in active providers" : "No models match your filter"}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            {stats.totalModels === 0
              ? "Connect a provider or add models in the Providers menu first."
              : "Try clearing the search query or switching to All Models."}
          </p>
        </Card>
      ) : (
        filteredProviders.map(([providerId, group]) => {
          const alias = group.alias || getProviderAlias(providerId);
          return (
            <Card key={providerId} className="lg-pane overflow-hidden" padding="none">
              {/* Provider Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5 bg-black/[0.015] dark:bg-white/[0.02]">
                <div className="flex items-center gap-3 min-w-0">
                  <ProviderIcon
                    providerId={providerId}
                    alt={group.name}
                    size={28}
                    className="rounded-lg shrink-0"
                    fallbackText={(group.name || providerId).slice(0, 2).toUpperCase()}
                    fallbackColor={group.color}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-text-main truncate">{group.name}</h3>
                      {alias && (
                        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 font-mono text-[10px] text-text-muted dark:bg-white/[0.07]">
                          {alias}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-text-muted tabular-nums">
                  {group.models.length} model{group.models.length === 1 ? "" : "s"}
                </span>
              </div>

              {/* Models Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wide text-text-muted">
                      <th className="px-5 py-2.5 text-left font-semibold">Model</th>
                      {RATE_FIELDS.map((field) => (
                        <th key={field.key} className="px-3 py-2.5 text-right font-semibold" title={field.hint}>
                          <div>{field.label}</div>
                          <div className="text-[10px] font-normal normal-case text-text-muted/70">Rp / 1M</div>
                        </th>
                      ))}
                      <th className="px-5 py-2.5 text-right font-semibold w-[140px]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {group.models.map((model) => {
                      const k = modelKey(providerId, model.id);
                      const snap = pricingSnapshot[k] || {};
                      const draft = drafts[k] || { input: "", output: "", cache_creation: "", cached: "" };
                      const isDirty = !isDraftEqual(draft, savedDrafts[k]);
                      const isBusy = savingKeys.has(k) || savingAll;
                      const isCustom = Boolean(snap.hasCustom);

                      return (
                        <tr key={k} className="hover:bg-black/[0.015] dark:hover:bg-white/[0.02] transition-colors">
                          <td className="px-5 py-3 align-top">
                            <div className="flex flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-medium text-text-main break-all">{model.name || model.id}</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    isCustom
                                      ? "bg-[#1E66EE]/12 text-[#1E66EE] dark:bg-cyan-400/12 dark:text-cyan-300"
                                      : "bg-black/[0.05] text-text-muted dark:bg-white/[0.07]"
                                  }`}
                                >
                                  {isCustom ? "Custom" : "Default"}
                                </span>
                              </div>
                              {model.name && model.name !== model.id && (
                                <code className="text-[11px] font-mono text-text-muted break-all">{model.id}</code>
                              )}
                            </div>
                          </td>

                          {RATE_FIELDS.map((field) => {
                            const defaultUsd = snap.defaultRates?.[field.key] || 0;
                            const defaultIdr = usdToIdrRounded(defaultUsd, 2);
                            const rawVal = draft[field.key] ?? "";
                            const hasFieldOverride = rawVal !== "";
                            return (
                              <td key={field.key} className="px-3 py-3 align-top text-right">
                                <div className="flex flex-col items-end gap-1">
                                  <div className="relative w-32">
                                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-text-muted">
                                      Rp
                                    </span>
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      aria-label={`${model.id} ${field.label} (Rp per 1M tokens)`}
                                      placeholder={idrFormatter.format(defaultIdr)}
                                      value={rawVal}
                                      disabled={isBusy}
                                      onChange={(e) => handleFieldChange(k, field.key, e.target.value)}
                                      className={`h-8 w-full rounded-[10px] pl-7 pr-2.5 text-right text-xs font-mono text-text-main lg-inset placeholder-text-muted/60 focus:outline-none focus:ring-2 focus:ring-brand-500/30 ${
                                        hasFieldOverride ? "ring-1 ring-[#1E66EE]/45 dark:ring-cyan-400/45" : ""
                                      }`}
                                    />
                                  </div>
                                  <span className="text-[10px] text-text-muted/75 tabular-nums">
                                    Default: {formatRp(defaultIdr)}
                                  </span>
                                </div>
                              </td>
                            );
                          })}

                          <td className="px-5 py-3 align-top text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="xs"
                                variant={isDirty ? "primary" : "secondary"}
                                disabled={!isDirty || isBusy}
                                loading={savingKeys.has(k)}
                                onClick={() => handleSaveModel(providerId, model.id)}
                              >
                                Save
                              </Button>
                              <button
                                type="button"
                                disabled={!isCustom || isBusy}
                                onClick={() => handleResetModel(providerId, model.id)}
                                title="Reset to default pricing"
                                aria-label={`Reset ${model.id} to default pricing`}
                                className="inline-flex size-7 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-black/5 hover:text-danger disabled:opacity-35 disabled:pointer-events-none dark:hover:bg-white/5"
                              >
                                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">restart_alt</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}
