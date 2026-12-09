import React from 'react';

interface LandingPageProps {
  onEnterApp: (initialTab?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col justify-between px-6 py-7 md:px-12 pointer-events-none">
      {/* Minimal Floating Header */}
      <header className="flex items-center justify-between max-w-6xl w-full mx-auto pointer-events-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8] font-bold text-sm">
            M
          </div>
          <span className="text-base font-bold tracking-tight text-[#F8FAFC]">MindGraph</span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onEnterApp('developer')}
            className="px-3.5 py-1.5 rounded-lg bg-black/50 hover:bg-white/[0.1] border border-white/[0.12] text-xs font-medium text-[#F8FAFC] backdrop-blur-md transition-colors"
          >
            Developer &amp; Git
          </button>
          <button
            onClick={() => onEnterApp('graph')}
            className="px-4 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-black text-xs font-semibold transition-colors"
          >
            Launch App
          </button>
        </div>
      </header>

      {/* Clean Floating Hero over the Interactive 3D Background */}
      <main className="my-auto text-center max-w-2xl mx-auto space-y-6">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#F8FAFC] leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
          MindGraph
        </h1>
        <p className="text-sm md:text-base text-[#CBD5E1] leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
          Move your cursor to steer the 3D constellation. Enter the workspace to manage your knowledge graph, 3D simulation, and Git projects.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2 pointer-events-auto">
          <button
            onClick={() => onEnterApp('graph')}
            className="px-6 py-3 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-black text-sm font-semibold transition-all shadow-[0_0_25px_rgba(56,189,248,0.35)]"
          >
            Open Workspace
          </button>
          <button
            onClick={() => onEnterApp('mesh')}
            className="px-6 py-3 rounded-xl bg-black/60 hover:bg-white/[0.1] border border-white/[0.18] text-[#F8FAFC] text-sm font-medium backdrop-blur-md transition-all"
          >
            3D Simulation
          </button>
        </div>
      </main>

      <footer className="text-center text-[11px] text-[#71717A]">
        MindGraph • Interactive 3D Black Galaxy
      </footer>
    </div>
  );
};
