"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { RequestLogger, SegmentedControl } from "@/shared/components";
import UsageStats, { UsagePageSkeleton, UsageStatsSkeleton } from "@/shared/components/UsageStats";
import RequestDetailsTab from "./components/RequestDetailsTab";
import {
  DEFAULT_USAGE_CURRENCY,
  USAGE_CURRENCY_STORAGE_KEY,
  USD_TO_IDR_RATE,
} from "@/shared/utils/currency";

const CURRENCY_OPTIONS = [
  { value: "IDR", label: "Rp IDR" },
  { value: "USD", label: "$ USD" },
];

const CURRENCY_CHANGE_EVENT = "ihome-usage-currency-change";

const subscribeCurrency = (callback) => {
  if (typeof window === "undefined") return () => {};
  const onChange = (e) => {
    if (!e || !e.key || e.key === USAGE_CURRENCY_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onChange);
  window.addEventListener(CURRENCY_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CURRENCY_CHANGE_EVENT, onChange);
  };
};

const getCurrencySnapshot = () => {
  if (typeof window === "undefined") return DEFAULT_USAGE_CURRENCY;
  try {
    const saved = window.localStorage.getItem(USAGE_CURRENCY_STORAGE_KEY);
    return saved === "USD" || saved === "IDR" ? saved : DEFAULT_USAGE_CURRENCY;
  } catch {
    return DEFAULT_USAGE_CURRENCY;
  }
};

const getServerCurrencySnapshot = () => DEFAULT_USAGE_CURRENCY;

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "24h", label: "24h" },
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "60d", label: "60D" },
  { value: "all", label: "All" },
];

export default function UsagePage() {
  return (
    <Suspense fallback={<UsagePageSkeleton />}>
      <UsageContent />
    </Suspense>
  );
}

function UsageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [period, setPeriod] = useState("today");
  const currency = useSyncExternalStore(
    subscribeCurrency,
    getCurrencySnapshot,
    getServerCurrencySnapshot
  );

  const handleCurrencyChange = (nextCurrency) => {
    try {
      window.localStorage.setItem(USAGE_CURRENCY_STORAGE_KEY, nextCurrency);
      window.dispatchEvent(new Event(CURRENCY_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const tabFromUrl = searchParams.get("tab");
  const activeTab = tabFromUrl && ["overview", "logs", "details"].includes(tabFromUrl)
    ? tabFromUrl
    : "overview";

  const handleTabChange = (value) => {
    if (value === activeTab) return;
    const params = new URLSearchParams(searchParams);
    params.set("tab", value);
    router.push(`/dashboard/usage?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="flex min-w-0 flex-col gap-6 px-1 sm:px-0">
      {/* Tabs + period selector on same row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl
          options={[
            { value: "overview", label: "Overview" },
            { value: "details", label: "Details" },
          ]}
          value={activeTab}
          onChange={handleTabChange}
          className="w-full sm:w-auto"
        />
        {activeTab === "overview" && (
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <span title={`Rate: 1 USD = Rp ${new Intl.NumberFormat("id-ID").format(USD_TO_IDR_RATE)}`}>
              <SegmentedControl
                options={CURRENCY_OPTIONS}
                value={currency}
                onChange={handleCurrencyChange}
                size="sm"
                ariaLabel="Currency mode"
                className="w-auto"
              />
            </span>
            <SegmentedControl
              options={PERIODS}
              value={period}
              onChange={setPeriod}
              size="sm"
              className="w-full sm:w-auto"
            />
          </div>
        )}
      </div>

      {activeTab === "overview" && (
        <Suspense fallback={<UsageStatsSkeleton />}>
          {/* OLD: <UsageStats period={period} setPeriod={setPeriod} hidePeriodSelector /> */}
          <UsageStats period={period} setPeriod={setPeriod} currency={currency} hidePeriodSelector />
        </Suspense>
      )}
      {activeTab === "logs" && <RequestLogger />}
      {activeTab === "details" && <RequestDetailsTab />}
    </div>
  );
}
