"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Navigation() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();

  return (
    // OLD: <nav className="fixed top-0 z-50 w-full bg-[#1a1a1a]/95 border-b border-[#3a3a3a]">
    <nav className="fixed top-0 z-50 w-full bg-[#070d1a]/90 backdrop-blur-md border-b border-sky-400/15">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <button
          type="button"
          className="flex items-center gap-3 cursor-pointer bg-transparent border-none p-0"
          onClick={() => router.push("/")}
          aria-label="Navigate to home"
        >
          {/* OLD:
          <div className="size-8 rounded bg-linear-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white">
            <span className="material-symbols-outlined text-[20px]">hub</span>
          </div>
          <h2 className="text-white text-xl font-bold tracking-tight">9Router</h2>
          */}
          {/* OLD: <div className="size-8 rounded-lg overflow-hidden bg-white ring-1 ring-white/15 shrink-0"><img src="/ihomerouter.jpeg" alt="iHome - Router logo" className="w-full h-full object-cover" /></div> */}
          <div className="size-8 rounded-lg overflow-hidden bg-[#0b1020] ring-1 ring-white/15 shrink-0">
            <img src="/ihomerouter-gelap-compressed.jpg" alt="iHome - Router logo" className="w-full h-full object-cover" />
          </div>
          <h2 className="text-white text-xl font-bold tracking-tight">iHome - Router</h2>
        </button>

        {/* Desktop menu */}
        <div className="hidden md:flex items-center gap-8">
          <a className="text-white/70 hover:text-white text-sm font-medium transition-colors" href="#features">Features</a>
          <a className="text-white/70 hover:text-white text-sm font-medium transition-colors" href="#how-it-works">How it Works</a>
          <a className="text-white/70 hover:text-white text-sm font-medium transition-colors" href="https://github.com/decolua/9router#readme" target="_blank" rel="noopener noreferrer">Docs</a>
          <a className="text-white/70 hover:text-white text-sm font-medium transition-colors flex items-center gap-1" href="https://github.com/decolua/9router" target="_blank" rel="noopener noreferrer">
            GitHub <span className="material-symbols-outlined text-[14px]">open_in_new</span>
          </a>
        </div>

        {/* CTA + Mobile menu */}
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.push("/dashboard")}
            // OLD: className="hidden sm:flex h-9 items-center justify-center rounded-lg px-4 bg-[#e56a4a] hover:bg-[#c24a2f] transition-all text-[#1a1a1a] text-sm font-bold shadow-[var(--shadow-soft)] hover:shadow-[var(--shadow-soft)]"
            // OLD: className="hidden sm:flex h-9 items-center justify-center rounded-lg px-4 bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:from-[#0369a1] hover:to-[#4338ca] transition-all text-white text-sm font-bold shadow-[var(--shadow-warm)]"
            className="hidden sm:flex h-9 items-center justify-center rounded-lg px-4 bg-[#1E66EE] hover:bg-[#1652C8] transition-all text-white text-sm font-bold shadow-[var(--shadow-warm)]"
          >
            Get Started
          </button>
          <button
            type="button"
            className="md:hidden text-white p-2 -mr-2"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span className="material-symbols-outlined">{mobileMenuOpen ? "close" : "menu"}</span>
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div id="landing-mobile-menu" className="md:hidden border-t border-sky-400/15 bg-[#070d1a]">
          <div className="flex flex-col gap-4 p-6">
            <a className="text-white/70 hover:text-white text-sm font-medium transition-colors" href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a className="text-white/70 hover:text-white text-sm font-medium transition-colors" href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it Works</a>
            <a className="text-white/70 hover:text-white text-sm font-medium transition-colors" href="https://github.com/decolua/9router#readme" target="_blank" rel="noopener noreferrer">Docs</a>
            <a className="text-white/70 hover:text-white text-sm font-medium transition-colors" href="https://github.com/decolua/9router" target="_blank" rel="noopener noreferrer">GitHub</a>
            <button 
              onClick={() => router.push("/dashboard")}
              // OLD: className="h-9 rounded-lg bg-[#e56a4a] hover:bg-[#c24a2f] text-[#1a1a1a] text-sm font-bold"
              // OLD: className="h-9 rounded-lg bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:from-[#0369a1] hover:to-[#4338ca] text-white text-sm font-bold"
              className="h-9 rounded-lg bg-[#1E66EE] hover:bg-[#1652C8] text-white text-sm font-bold"
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}

