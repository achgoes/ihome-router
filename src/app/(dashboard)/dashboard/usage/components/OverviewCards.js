"use client";

import PropTypes from "prop-types";
import Card from "@/shared/components/Card";
import { DEFAULT_USAGE_CURRENCY, formatUsageCost } from "@/shared/utils/currency";

const fmt = (n) => new Intl.NumberFormat().format(n || 0);
// OLD: const fmtCost = (n) => `$${(n || 0).toFixed(2)}`;

export default function OverviewCards({ stats, currency = DEFAULT_USAGE_CURRENCY }) {
  const costDisplay = formatUsageCost(stats.totalCost, currency, { decimals: 2 });
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 sm:gap-4">
      <Card className="flex min-w-0 flex-col items-center text-center gap-1 px-3 py-3 sm:px-4">
        <span className="text-text-muted text-xs uppercase font-semibold sm:text-sm">Total Requests</span>
        <span className="w-full truncate text-lg font-bold text-text-main tabular-nums xl:text-xl" title={fmt(stats.totalRequests)}>{fmt(stats.totalRequests)}</span>
      </Card>
      <Card className="flex min-w-0 flex-col items-center text-center gap-1 px-3 py-3 sm:px-4">
        <span className="text-text-muted text-xs uppercase font-semibold sm:text-sm">Total Input Tokens</span>
        <span className="w-full truncate text-lg font-bold text-primary tabular-nums xl:text-xl" title={fmt(stats.totalPromptTokens)}>{fmt(stats.totalPromptTokens)}</span>
      </Card>
      <Card className="flex min-w-0 flex-col items-center text-center gap-1 px-3 py-3 sm:px-4">
        <span className="text-text-muted text-xs uppercase font-semibold sm:text-sm">Cached Tokens</span>
        <span className="w-full truncate text-lg font-bold text-info tabular-nums xl:text-xl" title={fmt(stats.totalCachedTokens)}>{fmt(stats.totalCachedTokens)}</span>
      </Card>
      <Card className="flex min-w-0 flex-col items-center text-center gap-1 px-3 py-3 sm:px-4">
        <span className="text-text-muted text-xs uppercase font-semibold sm:text-sm">Output Tokens</span>
        <span className="w-full truncate text-lg font-bold text-success tabular-nums xl:text-xl" title={fmt(stats.totalCompletionTokens)}>{fmt(stats.totalCompletionTokens)}</span>
      </Card>
      <Card className="flex min-w-0 flex-col items-center text-center gap-1 px-3 py-3 sm:px-4">
        <span className="text-text-muted text-xs uppercase font-semibold sm:text-sm">Est. Cost</span>
        {/* OLD: <span className="w-full truncate text-lg font-bold text-warning tabular-nums xl:text-xl" title={`~${fmtCost(stats.totalCost)}`}>~{fmtCost(stats.totalCost)}</span> */}
        <span className="w-full truncate text-lg font-bold text-warning tabular-nums xl:text-xl" title={`~${costDisplay.primary} (${costDisplay.secondary})`}>
          ~{costDisplay.primary}
        </span>
        <span className="text-[11px] text-text-muted/70 tabular-nums">
          ~{costDisplay.secondary}
        </span>
        <span className="text-[10px] text-text-muted/80">Estimated, not actual billing</span>
      </Card>
    </div>
  );
}

OverviewCards.propTypes = {
  stats: PropTypes.object.isRequired,
  currency: PropTypes.oneOf(["IDR", "USD"]),
};
