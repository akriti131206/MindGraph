import React from 'react';

interface LandingPageProps {
  onEnterApp: (initialTab?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  return (
    <div className="relative z-10 min-h-screen flex flex-col justify-between px-6 py-8 md:px-12 max-w-6xl mx-auto">
      {/* Top Nav */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8] font-bold text-sm">
            M
          </div>
          <span className="text-base font-bold tracking-tight text-[#F8FAFC]">MindGraph</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onEnterApp('developer')}
            className="px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-[#F8FAFC] transition-colors"
          >
            Developer & Git
          </button>
          <button
            onClick={() => onEnterApp('dashboard')}
            className="px-4 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-black text-xs font-semibold transition-colors"
          >
            Launch App
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="my-auto py-16 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-[11px] text-[#38BDF8]">
          3D Knowledge Constellation • Supabase Powered
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#F8FAFC] max-w-3xl mx-auto leading-tight">
          Map Your Knowledge, Code &amp; Projects in 3D Space
        </h1>
        <p className="text-sm md:text-base text-[#94A3B8] max-w-2xl mx-auto leading-relaxed">
          Connect notes, research PDFs, and GitHub repositories inside an interactive Black Galaxy workspace—backed by Supabase Auth and an encrypted Secret Key Vault.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onEnterApp('dashboard')}
            className="px-6 py-3 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-black text-sm font-semibold transition-colors"
          >
            Open Workspace
          </button>
          <button
            onClick={() => onEnterApp('mesh')}
            className="px-6 py-3 rounded-xl bg-black/80 hover:bg-white/[0.08] border border-white/[0.14] text-[#F8FAFC] text-sm font-medium transition-colors"
          >
            Explore 3D Simulation
          </button>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-12 text-left">
          <div className="p-5 rounded-2xl bg-[#050507]/85 border border-white/[0.08] backdrop-blur-md space-y-1.5">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">3D Galaxy Simulation</h3>
            <p className="text-xs text-[#94A3B8]">
              Wire concepts, PDFs, and synthesis nodes with automatic endpoint arrangement.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#050507]/85 border border-white/[0.08] backdrop-blur-md space-y-1.5">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Developer &amp; Git Hub</h3>
            <p className="text-xs text-[#94A3B8]">
              Sync GitHub repositories or add custom Git projects per authenticated user.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#050507]/85 border border-white/[0.08] backdrop-blur-md space-y-1.5">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Secret Key Vault</h3>
            <p className="text-xs text-[#94A3B8]">
              Store and manage API tokens securely in Supabase with Row-Level Security.
            </p>
          </div>
        </div>
      </main>

      <footer className="text-center text-[11px] text-[#71717A]">
        MindGraph • Black Galaxy Workspace
      </footer>
    </div>
  );
};
