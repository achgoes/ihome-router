"use client";

import { cn } from "@/shared/utils/cn";

const variants = {
  // OLD: primary: "bg-[#e56a4a] hover:bg-[#c24a2f] text-white disabled:bg-surface-3 disabled:text-text-muted",
  // OLD: primary: "bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:from-[#0369a1] hover:to-[#4338ca] text-white shadow-[0_2px_12px_-2px_rgba(14,165,233,0.38)] disabled:bg-none disabled:bg-surface-3 disabled:text-text-muted disabled:shadow-none",
  primary: "bg-[#1E66EE] hover:bg-[#1652C8] text-white shadow-[0_2px_12px_-2px_rgba(30,102,238,0.42)] disabled:bg-surface-3 disabled:text-text-muted disabled:shadow-none",
  secondary: "bg-white/60 hover:bg-white/80 dark:bg-sky-400/10 dark:hover:bg-sky-400/16 border border-border text-text-main disabled:opacity-50",
  outline: "bg-transparent border border-border text-text-main hover:bg-black/[0.03] dark:hover:bg-white/[0.05]",
  ghost: "text-text-muted hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-text-main",
  danger: "bg-red-600 hover:bg-red-700 text-white disabled:bg-surface-3 disabled:text-text-muted",
  success: "bg-green-700 hover:bg-green-800 text-white disabled:bg-surface-3 disabled:text-text-muted",
};

const sizes = {
  xs: "h-6 px-2.5 text-[11px] rounded-full gap-1.5",
  sm: "h-7 px-3 text-xs rounded-full",
  md: "h-9 px-4 text-sm rounded-full",
  lg: "h-11 px-6 text-sm rounded-full",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  icon,
  iconRight,
  disabled = false,
  loading = false,
  fullWidth = false,
  className,
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        "lg-btn inline-flex items-center justify-center gap-2 font-semibold cursor-pointer whitespace-nowrap",
        "transition-all duration-150 ease-out",
        "active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span aria-hidden="true" className={cn("material-symbols-outlined animate-spin", size === "xs" ? "text-[14px]" : "text-[18px]")}>progress_activity</span>
      ) : icon ? (
        <span aria-hidden="true" className={cn("material-symbols-outlined", size === "xs" ? "text-[14px]" : "text-[18px]")}>{icon}</span>
      ) : null}
      {children}
      {iconRight && !loading && (
        <span aria-hidden="true" className={cn("material-symbols-outlined", size === "xs" ? "text-[14px]" : "text-[18px]")}>{iconRight}</span>
      )}
    </button>
  );
}
