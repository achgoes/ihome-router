"use client";

export default function HeroSection() {
  return (
    <section className="relative pt-32 pb-20 px-6 min-h-[90vh] flex flex-col items-center justify-center overflow-hidden">
      {/* Glow effect */}
      {/* OLD: rgba(229,106,74,0.10) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] pointer-events-none" style={{ background: "radial-gradient(closest-side, rgba(34,211,238,0.14), transparent)" }}></div>
      
      <div className="relative z-10 max-w-4xl w-full text-center flex flex-col items-center gap-8">
        {/* Version badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-[#0c1528]/70 px-3 py-1 text-xs font-medium text-[#22d3ee]">
          <span className="flex h-2 w-2 rounded-full bg-[#22d3ee] animate-pulse"></span>
          v1.0 is now live
        </div>

        {/* Main heading */}
        <h1 className="text-5xl md:text-7xl font-semibold leading-[1.1] tracking-tight">
          One Endpoint for <br/>
          {/* OLD: <span className="text-[#e56a4a]">All AI Providers</span> */}
          <span className="bg-gradient-to-r from-[#22d3ee] via-[#38bdf8] to-[#818cf8] bg-clip-text text-transparent">All AI Providers</span>
        </h1>

        {/* Description */}
        <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto font-light">
          AI endpoint proxy with web dashboard - A JavaScript port of CLIProxyAPI. Works seamlessly with Claude Code, OpenAI Codex, Cline, RooCode, and other CLI tools.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 w-full">
          {/* OLD: bg-gradient-to-r from-[#0284c7] to-[#2563eb] */}
          <button className="h-12 px-8 rounded-lg bg-[#1E66EE] hover:bg-[#1652C8] text-white text-base font-bold transition-all shadow-[var(--shadow-warm)] flex items-center gap-2">
            <span className="material-symbols-outlined">rocket_launch</span>
            Get Started
          </button>
          <a 
            href="https://github.com/decolua/9router" 
            target="_blank" 
            rel="noopener noreferrer"
            className="h-12 px-8 rounded-lg border border-sky-400/25 bg-[#0c1528] hover:bg-[#101b33] text-white text-base font-bold transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined">code</span>
            View on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}

