"use client";

import PropTypes from "prop-types";
import { formatUsageCost } from "@/shared/utils/currency";

const requestCountFormatter = new Intl.NumberFormat("id-ID");

/** Read-only lifetime usage status (total requests & IDR cost) for one API key row. */
export default function KeyUsageStatus({ usage }) {
  const totalRequests = Number(usage?.totalRequests) || 0;
  const totalCost = Number(usage?.totalCost) || 0;
  const formattedRequests = requestCountFormatter.format(totalRequests);
  const costDisplay = formatUsageCost(totalCost, "IDR");

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs" data-testid="key-usage-status">
      <span
        className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-2.5 py-0.5 text-text-muted dark:bg-white/[0.06]"
        title={`Total Requests: ${formattedRequests}`}
      >
        {/* OLD: <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">query_stats</span> */}
        <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
          bar_chart
        </span>
        <span>Total Requests</span>
        <span className="font-semibold text-text-main tabular-nums">{formattedRequests}</span>
      </span>
      <span
        className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-2.5 py-0.5 text-text-muted dark:bg-white/[0.06]"
        title={`${costDisplay.primary} (${costDisplay.secondary})`}
      >
        <span className="material-symbols-outlined text-[14px] text-warning" aria-hidden="true">
          payments
        </span>
        <span>Cost</span>
        <span className="font-semibold text-warning tabular-nums">{costDisplay.primary}</span>
      </span>
    </div>
  );
}

KeyUsageStatus.propTypes = {
  usage: PropTypes.shape({
    totalRequests: PropTypes.number,
    totalCost: PropTypes.number,
  }),
};
