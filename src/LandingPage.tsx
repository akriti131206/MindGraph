import React, { useState, useEffect } from 'react';

interface LandingPageProps {
  onEnterApp: (initialTab?: string) => void;
}

const SHOWCASE_COMPONENTS = [
  {
    id: 'mesh',
    title: '3D Galaxy Simulation',
    past: 'Static Folders',
    future: 'Live 3D Node Mesh',
    action: 'Open',
  },
  {
    id: 'graph',
    title: 'Knowledge Graph',
    past: 'Isolated Notes',
    future: 'Connected Constellation',
    action: 'Open',
  },
  {
    id: 'developer',
    title: 'Developer & Git',
    past: 'Local Clones',
    future: 'Cloud-Synced Repos',
    action: 'Open',
  },
  {
    id: 'vault',
    tab: 'developer',
    title: 'Secret Key Vault',
    past: 'Plaintext .env',
    future: 'RLS-Protected Vault',
    action: 'Open',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  const [phase, setPhase] = useState<'intro' | 'opening' | 'ready'>('intro');
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('opening'), 950);
    const t2 = setTimeout(() => setPhase('ready'), 1600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const heroDepth = Math.min(1, scrollY / 500);

  return (
    <div className="relative z-10 w-full min-h-screen px-6 py-7 md:px-12">
      {/* "M" Reveal Overlay */}
      {phase !== 'ready' && (
        <div
          onClick={() => setPhase('ready')}
          className={`fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm transition-all duration-700 cursor-pointer ${
            phase === 'opening' ? 'opacity-0 scale-150' : 'opacity-100 scale-100'
          }`}
        >
          <div className="relative flex items-center justify-center">
            <div className="absolute w-32 h-32 rounded-full bg-white/[0.06] blur-2xl animate-pulse" />
            <div className="w-24 h-24 rounded-3xl bg-[#08080B] border border-white/[0.18] flex items-center justify-center shadow-[0_0_50px_rgba(255,255,255,0.12)]">
              <span className="text-5xl font-extrabold tracking-tighter text-[#FAFAFA]">M</span>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Header */}
      <header
        className={`sticky top-4 z-20 flex items-center justify-between max-w-6xl w-full mx-auto px-4 py-2.5 rounded-2xl bg-[#07070A]/80 border border-white/[0.08] backdrop-blur-xl transition-all duration-700 ${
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
            className="px-3.5 py-1.5 rounded-lg bg-[#09090C]/90 hover:bg-[#141419] border border-white/[0.1] text-xs font-medium text-[#D4D4D8] transition-colors"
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

      {/* 3D Scroll-Depth Hero */}
      <section
        className={`min-h-[78vh] flex flex-col items-center justify-center text-center max-w-3xl mx-auto space-y-6 transition-opacity duration-700 ${
          phase === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          transform: `perspective(1200px) translateZ(${-heroDepth * 140}px) rotateX(${heroDepth * 10}deg)`,
          opacity: phase === 'ready' ? Math.max(0.25, 1 - heroDepth * 0.65) : 0,
        }}
      >
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-[#09090C]/90 border border-white/[0.1] text-[11px] text-[#A1A1AA]">
          <span className="line-through text-[#52525B]">Past</span>
          <span>→</span>
          <span className="text-[#F4F4F5] font-semibold">Future</span>
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#FAFAFA] leading-tight">
          MindGraph
        </h1>
        <p className="text-sm md:text-base text-[#A1A1AA]">
          Upgrade static files and scattered repos into a living 3D obsidian workspace.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onEnterApp('graph')}
            className="px-6 py-3 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#050507] text-sm font-semibold transition-all"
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
      </section>

      {/* 3D Scrollable Past → Future Component Layers */}
      <section className="max-w-4xl mx-auto py-12 space-y-8">
        {SHOWCASE_COMPONENTS.map((item, idx) => {
          const offset = Math.max(-1, Math.min(1, (scrollY - (idx + 1) * 220) / 380));
          const rotateX = offset * -8;
          const translateZ = (1 - Math.abs(offset)) * 35;

          return (
            <div
              key={item.id}
              onClick={() => onEnterApp(item.tab || item.id)}
              className="group cursor-pointer p-7 rounded-3xl bg-[#060608]/85 hover:bg-[#0B0B0F]/95 border border-white/[0.09] hover:border-white/[0.22] backdrop-blur-xl transition-all duration-300 shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
              style={{
                transform: `perspective(1100px) rotateX(${rotateX}deg) translateZ(${translateZ}px)`,
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="line-through text-[#52525B]">{item.past}</span>
                    <span className="text-[#71717A]">→</span>
                    <span className="text-[#E4E4E7] font-medium">{item.future}</span>
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-[#F4F4F5] group-hover:text-white">
                    {item.title}
                  </h2>
                </div>
                <span className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111116] group-hover:bg-[#F4F4F5] text-[#E4E4E7] group-hover:text-[#050507] border border-white/[0.12] text-xs font-semibold transition-colors">
                  {item.action} →
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Shiny Purple & Obsidian Creator Cards: Aisha & Gaurav */}
      <section className="max-w-4xl mx-auto pb-16 pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        {['Aisha', 'Gaurav'].map((name) => (
          <div
            key={name}
            className="relative overflow-hidden rounded-3xl p-7 border border-purple-400/30 backdrop-blur-xl transition-all duration-300 hover:scale-[1.02] hover:border-purple-300/60 shadow-[0_20px_60px_rgba(147,51,234,0.22)]"
            style={{
              background:
                'linear-gradient(135deg, rgba(18, 12, 28, 0.94) 0%, rgba(7, 7, 11, 0.96) 52%, rgba(88, 28, 135, 0.38) 100%)',
            }}
          >
            {/* Glossy sheen highlight */}
            <div
              className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full blur-2xl"
              style={{
                background: 'radial-gradient(circle, rgba(192, 132, 252, 0.28) 0%, rgba(0, 0, 0, 0) 70%)',
              }}
            />
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-500/35 to-[#09090D] border border-purple-400/40 flex items-center justify-center text-base font-bold text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.35)]">
                  {name[0]}
                </div>
                <h3 className="text-xl font-bold tracking-tight text-[#FAF5FF]">{name}</h3>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_12px_rgba(192,132,252,0.9)]" />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
