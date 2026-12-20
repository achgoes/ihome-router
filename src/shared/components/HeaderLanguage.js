"use client";

import { useState, useEffect } from "react";
import { getPreferredLocale } from "@/i18n/preference";
// OLD: import { LOCALE_FLAGS } from "@/shared/constants/locales";
import { LOCALE_SHORT_CODES } from "@/shared/constants/locales";
import LanguageSwitcher from "./LanguageSwitcher";

export default function HeaderLanguage() {
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState("en");

  useEffect(() => {
    setLocale(getPreferredLocale());
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex size-8 items-center justify-center rounded-full text-text-muted hover:text-text-main hover:bg-white/45 dark:hover:bg-white/8 transition-all"
        title="Language"
        aria-label="Change language"
        aria-haspopup="dialog"
        aria-expanded={open}
        data-i18n-skip="true"
      >
        {/* OLD: <span className="text-lg leading-none">{LOCALE_FLAGS[locale] || "🌐"}</span> */}
        <span className="text-xs font-semibold tracking-wide leading-none">
          {LOCALE_SHORT_CODES[locale] || "US"}
        </span>
      </button>

      <LanguageSwitcher
        hideTrigger
        isOpen={open}
        onClose={(next) => {
          setOpen(false);
          setLocale(next);
        }}
      />
    </>
  );
}
