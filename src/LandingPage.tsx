import React, { useState, useEffect } from 'react';

interface LandingPageProps {
  onEnterApp: (initialTab?: string) => void;
}

const SHOWCASE_COMPONENTS = [
  {
    id: 'mesh',
    title: '3D Galaxy Simulation',
    tag: 'Interactive Node Mesh',
    desc: 'Spawn PDFs, concepts, and AI nodes in deep space. Wire endpoints and auto-arrange your entire topology in one click.',
    action: 'Open 3D Simulation',
  },
  {
    id: 'graph',
    title: 'Knowledge Graph',
    tag: 'Connected Workspace',
    desc: 'Organize notes, documents, and research pipelines in an ultra-black obsidian interface with instant search.',
    action: 'Open Knowledge Graph',
  },
  {
    id: 'developer',
    title: 'Developer & Git Hub',
    tag: 'Supabase + GitHub Sync',
    desc: 'Authenticate via Supabase, sync your GitHub repositories, or track custom Git projects per user.',
    action: 'Open Developer Hub',
  },
  {
    id: 'vault',
    tab: 'developer',
    title: 'Secret Key Vault',
    tag: 'Row-Level Security',
    desc: 'Upload, mask, reveal, and manage API tokens and GitHub PATs scoped strictly to your Supabase account.',
    action: 'Manage Secrets',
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
      {/* Cinematic "M" Reveal Overlay */}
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
          <span className="mt-4 text-[11px] uppercase tracking-[0.35em] text-[#71717A]">
            MindGraph
          </span>
        </div>
      )}

      {/* Sticky Obsidian Header */}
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

      {/* Section 1: 3D Scroll-Depth Hero */}
      <section
        className={`min-h-[78vh] flex flex-col items-center justify-center text-center max-w-3xl mx-auto space-y-6 transition-opacity duration-700 ${
          phase === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          transform: `perspective(1200px) translateZ(${-heroDepth * 140}px) rotateX(${heroDepth * 10}deg)`,
          opacity: phase === 'ready' ? Math.max(0.25, 1 - heroDepth * 0.65) : 0,
        }}
      >
        <span className="text-[11px] uppercase tracking-[0.28em] text-[#71717A]">
          Ultra Black • Obsidian 3D OS
        </span>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#FAFAFA] leading-tight">
          Scroll Into Your 3D Knowledge Space
        </h1>
        <p className="text-sm md:text-base text-[#A1A1AA] leading-relaxed max-w-xl">
          Move your cursor to steer the obsidian aurora &amp; 3D constellation. Scroll down to explore every workspace component in 3D depth.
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
        <p className="pt-8 text-[11px] text-[#52525B] animate-bounce">
          ↓ Scroll to explore 3D components
        </p>
      </section>

      {/* Section 2: 3D Scrollable Component Layers */}
      <section className="max-w-5xl mx-auto py-16 space-y-12">
        {SHOWCASE_COMPONENTS.map((item, idx) => {
          const offset = Math.max(-1, Math.min(1, (scrollY - (idx + 1) * 240) / 380));
          const rotateX = offset * -8;
          const translateZ = (1 - Math.abs(offset)) * 35;

          return (
            <div
              key={item.id}
              onClick={() => onEnterApp(item.tab || item.id)}
              className="group cursor-pointer p-7 md:p-9 rounded-3xl bg-[#060608]/85 hover:bg-[#0B0B0F]/95 border border-white/[0.09] hover:border-white/[0.22] backdrop-blur-xl transition-all duration-300 shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
              style={{
                transform: `perspective(1100px) rotateX(${rotateX}deg) translateZ(${translateZ}px)`,
              }}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2 max-w-2xl">
                  <span className="inline-block text-[10px] uppercase tracking-[0.22em] text-[#71717A]">
                    0{idx + 1} • {item.tag}
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold text-[#F4F4F5] group-hover:text-white">
                    {item.title}
                  </h2>
                  <p className="text-xs md:text-sm text-[#A1A1AA] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111116] group-hover:bg-[#F4F4F5] text-[#E4E4E7] group-hover:text-[#050507] border border-white/[0.12] text-xs font-semibold transition-colors">
                  {item.action} →
                </span>
              </div>
            </div>
          );
        })}
      </section>

      <footer className="max-w-6xl mx-auto pt-8 pb-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52525B]">
        <span>MindGraph • Ultra Black &amp; Obsidian 3D</span>
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="hover:text-[#A1A1AA] transition-colors"
        >
          Back to top ↑
        </button>
      </footer>
    </div>
  );
};
