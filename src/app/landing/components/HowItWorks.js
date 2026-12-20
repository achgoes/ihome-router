"use client";

export default function HowItWorks() {
  return (
    // OLD: <section className="py-24 border-y border-[#3a3a3a] bg-[#262626]/30" id="how-it-works">
    <section className="py-24 border-y border-sky-400/15 bg-[#0c1528]/50" id="how-it-works">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-16">
          {/* OLD: <h2 className="text-3xl md:text-4xl font-bold mb-4">How 9Router Works</h2> */}
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How iHome - Router Works</h2>
          <p className="text-white/60 max-w-xl text-lg">
            Data flows seamlessly from your application through our intelligent routing layer to the best provider for the job.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Connection line */}
          {/* OLD: via-[#e56a4a] */}
          <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-[2px] bg-linear-to-r from-sky-900 via-[#22d3ee] to-indigo-500 -z-10"></div>
          
          {/* Step 1: CLI & SDKs */}
          <div className="flex flex-col gap-6 relative group">
            <div className="w-24 h-24 rounded-2xl bg-[#0c1528] border border-sky-400/20 flex items-center justify-center shadow-xl group-hover:border-sky-400/50 transition-colors z-10 mx-auto md:mx-0">
              <span className="material-symbols-outlined text-4xl text-white/70">terminal</span>
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">1. CLI &amp; SDKs</h3>
              <p className="text-sm text-white/60">
                Your requests start from your favorite tools or our unified SDK. Just change the base URL.
              </p>
            </div>
          </div>

          {/* Step 2: iHome - Router Hub */}
          <div className="flex flex-col gap-6 relative group md:items-center md:text-center">
            <div className="w-24 h-24 rounded-2xl bg-[#0c1528] border-2 border-[#22d3ee] flex items-center justify-center shadow-[var(--shadow-warm)] z-10 mx-auto">
              <span className="material-symbols-outlined text-4xl text-[#22d3ee] animate-pulse">hub</span>
            </div>
            <div>
              {/* OLD: <h3 className="text-xl font-bold mb-2 text-[#e56a4a]">2. 9Router Hub</h3> */}
              <h3 className="text-xl font-bold mb-2 text-[#22d3ee]">2. iHome - Router Hub</h3>
              <p className="text-sm text-white/60">
                Our engine analyzes the prompt, checks provider health, and routes for lowest latency or cost.
              </p>
            </div>
          </div>

          {/* Step 3: AI Providers */}
          <div className="flex flex-col gap-6 relative group md:items-end md:text-right">
            <div className="w-24 h-24 rounded-2xl bg-[#0c1528] border border-sky-400/20 flex items-center justify-center shadow-xl group-hover:border-sky-400/50 transition-colors z-10 mx-auto md:mx-0">
              <div className="grid grid-cols-2 gap-2">
                <div className="w-6 h-6 rounded bg-white/10"></div>
                <div className="w-6 h-6 rounded bg-white/10"></div>
                <div className="w-6 h-6 rounded bg-white/10"></div>
                <div className="w-6 h-6 rounded bg-white/10"></div>
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">3. AI Providers</h3>
              <p className="text-sm text-white/60">
                The request is fulfilled by OpenAI, Anthropic, Gemini, or others instantly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

