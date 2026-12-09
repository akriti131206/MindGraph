import React, { useState, useEffect } from 'react';

interface LandingPageProps {
  onEnterApp: (initialTab?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  const [phase, setPhase] = useState<'intro' | 'opening' | 'ready'>('intro');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('opening'), 1000);
    const t2 = setTimeout(() => setPhase('ready'), 1650);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col justify-between px-6 py-7 md:px-12 pointer-events-none">
      {/* Cinematic "M" Reveal Overlay */}
      {phase !== 'ready' && (
        <div
          onClick={() => setPhase('ready')}
          className={`fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/75 backdrop-blur-sm transition-all duration-700 pointer-events-auto cursor-pointer ${
            phase === 'opening' ? 'opacity-0 scale-150' : 'opacity-100 scale-100'
          }`}
        >
          <div className="relative flex items-center justify-center">
            <div className="absolute w-32 h-32 rounded-full bg-white/[0.06] blur-2xl animate-pulse" />
            <div className="w-24 h-24 rounded-3xl bg-[#08080B] border border-white/[0.18] flex items-center justify-center shadow-[0_0_50px_rgba(255,255,255,0.12)]">
              <span className="text-5xl font-extrabold tracking-tighter text-[#FAFAFA]">M</span>
            </div>
          </div>
          <span className="mt-4 text-[11px] uppercase tracking-[0.35em] text-[#71717A]">
            MindGraph
          </span>
        </div>
      )}

      {/* Minimal Obsidian Floating Header */}
      <header
        className={`flex items-center justify-between max-w-6xl w-full mx-auto pointer-events-auto transition-all duration-700 ${
          phase === 'ready' ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#0B0B0E] border border-white/[0.14] flex items-center justify-center text-[#F4F4F5] font-bold text-sm">
            M
          </div>
          <span className="text-base font-bold tracking-tight text-[#F4F4F5]">MindGraph</span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onEnterApp('developer')}
            className="px-3.5 py-1.5 rounded-lg bg-[#09090C]/90 hover:bg-[#141419] border border-white/[0.1] text-xs font-medium text-[#D4D4D8] backdrop-blur-md transition-colors"
          >
            Developer &amp; Git
          </button>
          <button
            onClick={() => onEnterApp('graph')}
            className="px-4 py-1.5 rounded-lg bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold transition-colors"
          >
            Launch App
          </button>
        </div>
      </header>

      {/* Clean Floating Hero over Ultra-Black Obsidian 3D Background */}
      <main
        className={`my-auto text-center max-w-2xl mx-auto space-y-6 transition-all duration-700 delay-100 ${
          phase === 'ready' ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#FAFAFA] leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
          MindGraph
        </h1>
        <p className="text-sm md:text-base text-[#A1A1AA] leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          Move your cursor to steer the 3D obsidian constellation. Enter the workspace to manage your knowledge graph, 3D simulation, and Git projects.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2 pointer-events-auto">
          <button
            onClick={() => onEnterApp('graph')}
            className="px-6 py-3 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#050507] text-sm font-semibold transition-all shadow-[0_0_25px_rgba(255,255,255,0.12)]"
          >
            Open Workspace
          </button>
          <button
            onClick={() => onEnterApp('mesh')}
            className="px-6 py-3 rounded-xl bg-[#09090C]/85 hover:bg-[#141419] border border-white/[0.14] text-[#E4E4E7] text-sm font-medium backdrop-blur-md transition-all"
          >
            3D Simulation
          </button>
        </div>
      </main>

      <footer
        className={`text-center text-[11px] text-[#52525B] transition-opacity duration-700 ${
          phase === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        MindGraph • Ultra Black &amp; Obsidian
      </footer>
    </div>
  );
};
