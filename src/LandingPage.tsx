import React, { useState, useEffect } from 'react';
import PatternWaves from './PatternWaves';
import alexanderImg from './assets/alexander-obsidian.jpg';
import illuminatiImg from './assets/illuminati-obsidian.jpg';

interface LandingPageProps {
  onEnterApp: (initialTab?: string) => void;
}

const SHOWCASE_COMPONENTS = [
  {
    id: 'mesh',
    tab: 'graph',
    index: '01',
    tag: 'NEURAL ENGINE',
    accent: '#38BDF8',
    title: '3D Galaxy Simulation',
    past: 'Static Folders',
    future: 'Live 3D Node Mesh',
    desc: 'Wire PDFs, URLs, and notes into an interactive energy-pulsing pipeline.',
    action: 'Launch Mesh',
  },
  {
    id: 'graph',
    tab: 'ask',
    index: '02',
    tag: 'GRAPHRAG CORE',
    accent: '#A78BFA',
    title: 'Knowledge Graph',
    past: 'Isolated Notes',
    future: 'Connected Constellation',
    desc: 'Auto-link concepts, uncover hidden bridges, and query across hops.',
    action: 'Explore Graph',
  },
  {
    id: 'developer',
    tab: 'developer',
    index: '03',
    tag: 'CLOUD GIT',
    accent: '#34D399',
    title: 'Developer & Git',
    past: 'Local Clones',
    future: 'Cloud-Synced Repos',
    desc: 'Sync GitHub repositories and architecture docs straight into your hub.',
    action: 'Open Hub',
  },
  {
    id: 'vault',
    tab: 'developer',
    index: '04',
    tag: 'RLS SECURITY',
    accent: '#F472B6',
    title: 'Secret Key Vault',
    past: 'Plaintext .env',
    future: 'RLS-Protected Vault',
    desc: 'Per-account isolated key storage for Gemini, OpenAI, GitHub, and Drive.',
    action: 'Open Vault',
  },
];

interface AtmCardData {
  name: string;
  role: string;
  tier: string;
  focus: string;
  last4: string;
  valid: string;
  cvv: string;
  gradient: string;
  borderClass: string;
  glowColor: string;
  accentText: string;
  badgeClass: string;
  dotClass: string;
}

const ATM_CARDS: AtmCardData[] = [
  {
    name: 'GAURAV',
    role: 'Full-Stack & Cloud Lead',
    tier: 'CHOSEN ONE',
    focus: '3D Engine • Supabase Vault',
    last4: '',
    valid: '',
    cvv: '',
    gradient:
      'linear-gradient(135deg, rgba(18, 15, 23, 0.94) 0%, rgba(6, 6, 8, 0.97) 52%, rgba(255, 255, 255, 0.09) 100%)',
    borderClass: 'border-white/[0.12] hover:border-white/[0.28]',
    glowColor: 'rgba(255, 255, 255, 0.1)',
    accentText: 'text-[#F4F4F5]',
    badgeClass: 'bg-white/[0.06] border-white/[0.16] text-[#E4E4E7]',
    dotClass: 'text-[#E4E4E7]/80',
  },
];

const IlluminatiEmblem: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <defs>
      <radialGradient id="eyeGlow" cx="50%" cy="35%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
        <stop offset="55%" stopColor="#e4e4e7" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="pyramidLeft" x1="15%" y1="20%" x2="60%" y2="90%">
        <stop offset="0%" stopColor="#f4f4f5" stopOpacity="0.32" />
        <stop offset="50%" stopColor="#71717a" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#09090b" stopOpacity="0.85" />
      </linearGradient>
      <linearGradient id="pyramidRight" x1="60%" y1="20%" x2="95%" y2="95%">
        <stop offset="0%" stopColor="#a1a1aa" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#050507" stopOpacity="0.95" />
      </linearGradient>
      <linearGradient id="stoneRim" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="50%" stopColor="#a1a1aa" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#3f3f46" stopOpacity="0.35" />
      </linearGradient>
    </defs>

    {/* Ambient halo behind capstone */}
    <circle cx="60" cy="40" r="46" fill="url(#eyeGlow)" />

    {/* Radiating chiaroscuro light rays */}
    <g stroke="url(#stoneRim)" strokeWidth="0.9" strokeLinecap="round" opacity="0.55">
      <line x1="60" y1="4" x2="60" y2="15" />
      <line x1="36" y1="10" x2="43" y2="21" />
      <line x1="84" y1="10" x2="77" y2="21" />
      <line x1="18" y1="26" x2="30" y2="34" />
      <line x1="102" y1="26" x2="90" y2="34" />
      <line x1="10" y1="48" x2="23" y2="49" />
      <line x1="110" y1="48" x2="97" y2="49" />
    </g>

    {/* 3D Sculpted Pyramid Facets */}
    <polygon points="60,18 60,98 14,98" fill="url(#pyramidLeft)" />
    <polygon points="60,18 106,98 60,98" fill="url(#pyramidRight)" />
    <polygon
      points="60,18 106,98 14,98"
      stroke="url(#stoneRim)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <line x1="60" y1="54" x2="60" y2="98" stroke="url(#stoneRim)" strokeWidth="0.9" opacity="0.35" />

    {/* Floating Capstone Gap & Carved Stone Tiers */}
    <line x1="39" y1="54" x2="81" y2="54" stroke="url(#stoneRim)" strokeWidth="1.6" opacity="0.85" />
    <line x1="31" y1="68" x2="89" y2="68" stroke="url(#stoneRim)" strokeWidth="1.1" opacity="0.45" />
    <line x1="23" y1="83" x2="97" y2="83" stroke="url(#stoneRim)" strokeWidth="1.1" opacity="0.35" />

    {/* Sculpted All-Seeing Eye */}
    <path
      d="M42 40 C50 30, 70 30, 78 40 C70 50, 50 50, 42 40 Z"
      stroke="url(#stoneRim)"
      strokeWidth="1.7"
      fill="rgba(6,6,8,0.85)"
    />
    <circle cx="60" cy="40" r="5" stroke="#F4F4F5" strokeWidth="1.4" opacity="0.9" />
    <circle cx="60" cy="40" r="2.1" fill="#FAFAFA" />
  </svg>
);

const RotatableAtmCard: React.FC<{ card: AtmCardData }> = ({ card }) => {
  const [rot, setRot] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const lastPtr = React.useRef({ x: 0, y: 0 });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    lastPtr.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - lastPtr.current.x;
    const dy = e.clientY - lastPtr.current.y;
    lastPtr.current = { x: e.clientX, y: e.clientY };
    setRot((prev) => ({
      x: prev.x - dy * 0.65,
      y: prev.y + dx * 0.65,
    }));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  return (
    <div className="space-y-2.5">
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => setRot((p) => ({ x: 0, y: p.y + 180 }))}
        className={`relative aspect-[1.586/1] cursor-grab active:cursor-grabbing select-none ${
          dragging ? '' : 'transition-transform duration-500 ease-out'
        }`}
        style={{
          transformStyle: 'preserve-3d',
          transform: `perspective(1200px) rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
        }}
      >
        {/* FRONT FACE */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-2xl p-6 flex flex-col justify-between border backdrop-blur-xl ${card.borderClass}`}
          style={{
            background: card.gradient,
            backfaceVisibility: 'hidden',
            transformStyle: 'preserve-3d',
            boxShadow: `0 24px 60px ${card.glowColor}, inset 0 0 48px rgba(0, 0, 0, 0.92)`,
          }}
        >
          {/* Photorealistic 3D Sculpted Obsidian Illuminati Pyramid (Recessed Depth Layer) */}
          <img
            src={illuminatiImg}
            alt="Obsidian Illuminati Pyramid"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-75 mix-blend-lighten scale-110"
            style={{ transform: 'translateZ(-14px)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(6,6,8,0.08) 0%, rgba(6,6,8,0.62) 68%, rgba(6,6,8,0.95) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent"
          />

          <div
            className="relative z-10 flex items-center justify-between"
            style={{ transform: 'translateZ(14px)' }}
          >
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold tracking-[0.22em] uppercase ${card.accentText}`}>
                MindGraph
              </span>
              <span className={`text-[9px] px-2 py-0.5 rounded-full border tracking-wider bg-black/50 backdrop-blur-md ${card.badgeClass}`}>
                {card.tier}
              </span>
            </div>
            <IlluminatiEmblem className="w-8 h-8 text-[#F4F4F5] drop-shadow-[0_0_12px_rgba(255,255,255,0.55)]" />
          </div>

          <div
            className="relative z-10 flex items-center justify-between gap-3"
            style={{ transform: 'translateZ(10px)' }}
          >
            <div className="w-11 h-8 rounded-md bg-gradient-to-br from-white/75 via-zinc-300/60 to-white/40 border border-white/30 shadow-inner shrink-0" />
            <div className="text-right">
              <p className="text-xs font-semibold text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{card.role}</p>
              <p className="text-[10px] text-white/70 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{card.focus}</p>
            </div>
          </div>

          <div
            className="relative z-10 flex items-end justify-between"
            style={{ transform: 'translateZ(18px)' }}
          >
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em] text-white/55">Chosen One</p>
              <p className="text-base font-bold tracking-[0.18em] text-white mt-0.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">{card.name}</p>
            </div>
            <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/50">
              MindGraph
            </span>
          </div>
        </div>

        {/* BACK FACE (visible when rotated 180°+) */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-2xl p-6 flex flex-col justify-between border backdrop-blur-xl ${card.borderClass}`}
          style={{
            background: card.gradient,
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            boxShadow: `0 24px 60px ${card.glowColor}`,
          }}
        >
          {/* Alexander the Great Obsidian Portrait Backdrop */}
          <img
            src={alexanderImg}
            alt="Alexander the Great"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-60 mix-blend-lighten"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(6,6,8,0.15) 0%, rgba(6,6,8,0.72) 70%, rgba(6,6,8,0.94) 100%)',
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-[9px] font-semibold uppercase tracking-[0.24em] px-2.5 py-0.5 rounded-full bg-black/60 border border-white/[0.18] text-[#E4E4E7] backdrop-blur-md">
              {card.tier}
            </span>
            <IlluminatiEmblem className="w-8 h-8 text-[#F4F4F5] drop-shadow-[0_0_12px_rgba(255,255,255,0.5)]" />
          </div>

          <div className="relative z-10 flex items-end justify-between">
            <div>
              <p className="text-[9px] uppercase tracking-[0.22em] text-white/60">Alexander</p>
              <p className="text-xl font-extrabold tracking-[0.26em] uppercase text-[#FAFAFA] drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)]">
                BLAD GOD
              </p>
            </div>
            <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/50">
              MindGraph
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-[10px] text-[#71717A]">
        <span>Drag to rotate 360°</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRot((p) => ({ x: p.x, y: p.y + 180 }))}
            className="hover:text-[#E4E4E7] transition-colors"
          >
            Flip 180°
          </button>
          <button
            type="button"
            onClick={() => setRot({ x: 0, y: 0 })}
            className="hover:text-[#E4E4E7] transition-colors"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  const [phase, setPhase] = useState<'intro' | 'opening' | 'ready'>('intro');
  const [scrollY, setScrollY] = useState(0);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);
  const [btnHovered, setBtnHovered] = useState(false);
  const activeFeature = SHOWCASE_COMPONENTS[activeFeatureIdx];

  useEffect(() => {
    if (featuresOpen || btnHovered) return;
    const id = setInterval(() => {
      setActiveFeatureIdx((prev) => (prev + 1) % SHOWCASE_COMPONENTS.length);
    }, 2600);
    return () => clearInterval(id);
  }, [featuresOpen, btnHovered]);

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
      {/* Full-Landing-Page PatternWaves Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
      >
        <PatternWaves
          preset="silk"
          color="#ffffff"
          backgroundColor="#120f17"
          fade="edges"
          interactive
          cursorSize={50}
          cursorStrength={0.6}
          pattern="square"
          wave="silk"
          spacing={9}
          markSize={0.95}
          depth={0.95}
          light={0}
          shine={0.8}
          contrast={1.2}
          speed={0.35}
          scale={1}
          direction={20}
          opacity={1}
          fadeSize={0.5}
          characters=".:-=+*#%@"
          intro
          paused={false}
        />
      </div>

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
            className="px-3.5 py-1.5 rounded-lg bg-[#09090C]/90 hover:bg-[#141419] border border-white/[0.14] text-xs font-medium text-[#F4F4F5] transition-colors"
          >
            Login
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
        className={`relative z-10 pt-14 pb-6 md:pt-20 md:pb-8 flex flex-col items-center justify-center text-center max-w-3xl mx-auto space-y-6 transition-opacity duration-700 ${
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
            onClick={() => onEnterApp('graph')}
            className="px-6 py-3 rounded-xl bg-[#09090C]/85 hover:bg-[#141419] border border-white/[0.14] text-[#E4E4E7] text-sm font-medium backdrop-blur-md transition-all"
          >
            3D Simulation
          </button>
        </div>

        {/* Dynamic Obsidian "Features" Pill Button — Cycles & Opens on Tap */}
        <div className="pt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setFeaturesOpen((prev) => !prev)}
            onMouseEnter={() => setBtnHovered(true)}
            onMouseLeave={() => setBtnHovered(false)}
            aria-expanded={featuresOpen}
            className={`group relative overflow-hidden inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-[#09090C]/85 hover:bg-[#141419] border backdrop-blur-xl active:scale-95 transition-all duration-300 shadow-[0_12px_36px_rgba(0,0,0,0.75)] ${
              featuresOpen ? 'border-white/[0.28] bg-[#141419]' : 'border-white/[0.14] hover:border-white/[0.26]'
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-75"
            />
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white/60 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F4F4F5] shadow-[0_0_8px_rgba(255,255,255,0.65)]" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A1A1AA] tabular-nums">
              {featuresOpen ? 'FEATURES' : activeFeature.index}
            </span>
            <span className="h-3 w-[1px] bg-white/[0.14]" />
            <span className="text-xs font-semibold tracking-tight text-[#FAFAFA] transition-all duration-300">
              {featuresOpen ? 'Close Showcase' : activeFeature.title}
            </span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-white transition-transform duration-300 ${
                featuresOpen ? 'rotate-180' : ''
              }`}
            >
              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </section>

      {/* Expandable Dynamic Features Showcase (Exact Obsidian UI & Theme) */}
      <section
        className={`relative z-10 max-w-4xl mx-auto transition-all duration-500 ease-out overflow-hidden ${
          featuresOpen
            ? 'max-h-[720px] opacity-100 translate-y-0 pb-12 -mt-6'
            : 'max-h-0 opacity-0 -translate-y-4 pointer-events-none pb-0'
        }`}
      >
        <div
          className="relative overflow-hidden rounded-3xl bg-[#060608]/88 border border-white/[0.1] backdrop-blur-xl shadow-[0_25px_70px_rgba(0,0,0,0.85)] p-5 md:p-6"
          style={{
            background:
              'linear-gradient(135deg, rgba(18, 15, 23, 0.92) 0%, rgba(6, 6, 8, 0.96) 55%, rgba(255, 255, 255, 0.05) 100%)',
          }}
        >
          {/* Subtle Silver-White Top Hairline */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            {/* Left: Dynamic Feature Selector */}
            <div className="md:col-span-5 flex flex-col gap-2">
              {SHOWCASE_COMPONENTS.map((item, idx) => {
                const isSelected = idx === activeFeatureIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveFeatureIdx(idx)}
                    className={`group text-left px-3.5 py-3 rounded-2xl border transition-all duration-300 ${
                      isSelected
                        ? 'bg-[#0B0B10]/95 border-white/[0.24] shadow-[0_10px_30px_rgba(0,0,0,0.6)]'
                        : 'bg-[#07070A]/75 border-white/[0.08] hover:border-white/[0.18] hover:bg-[#0B0B10]/80'
                    }`}
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A1A1AA] tabular-nums">
                      {item.index} • {item.tag}
                    </span>
                    <p className={`text-sm font-bold tracking-tight mt-1 ${isSelected ? 'text-[#FAFAFA]' : 'text-[#D4D4D8]'}`}>
                      {item.title}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right: Dynamic Live Preview Stage */}
            <div className="md:col-span-7 flex flex-col justify-between rounded-2xl bg-[#07070A]/85 border border-white/[0.09] p-5 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full blur-2xl"
                style={{
                  background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0) 70%)',
                }}
              />

              <div className="relative z-10 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.14] text-[9px] font-bold uppercase tracking-[0.18em] text-[#E4E4E7] tabular-nums">
                    {activeFeature.index} • {activeFeature.tag}
                  </span>
                  <span className="line-through text-[#52525B]">{activeFeature.past}</span>
                  <span className="text-[#71717A]">→</span>
                  <span className="text-[#F4F4F5] font-semibold tracking-tight">{activeFeature.future}</span>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-[#FAFAFA] tracking-tight">{activeFeature.title}</h3>
                <p className="text-xs md:text-[13px] text-[#A1A1AA] leading-relaxed">{activeFeature.desc}</p>

                {/* Monochrome Obsidian Mini Visual per Feature */}
                <div className="mt-4 p-3.5 rounded-xl bg-black/75 border border-white/[0.08]">
                  {activeFeature.id === 'mesh' && (
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#0B0B10] border border-white/[0.14] text-[#E4E4E7]">
                        PDF / URL
                      </span>
                      <span className="flex-1 h-[1.5px] bg-gradient-to-r from-white/20 via-white/70 to-white/20 animate-pulse" />
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#0B0B10] border border-white/[0.2] text-[#F4F4F5]">
                        AI Extractor
                      </span>
                      <span className="flex-1 h-[1.5px] bg-gradient-to-r from-white/20 via-white/70 to-white/20 animate-pulse" />
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#0B0B10] border border-white/[0.28] text-white">
                        Concept Star
                      </span>
                    </div>
                  )}
                  {activeFeature.id === 'graph' && (
                    <div className="flex items-center justify-between gap-3 text-[10px] font-mono text-[#E4E4E7]">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-white/80 animate-ping" />
                        <span>2-Hop GraphRAG Traversal</span>
                      </div>
                      <span className="text-[#A1A1AA]">14 nodes • 3 bridges</span>
                    </div>
                  )}
                  {activeFeature.id === 'developer' && (
                    <div className="flex items-center justify-between gap-3 text-[10px] font-mono">
                      <span className="text-[#F4F4F5]">● github/main</span>
                      <span className="text-[#A1A1AA]">Auto-ingested → Graph Nodes</span>
                    </div>
                  )}
                  {activeFeature.id === 'vault' && (
                    <div className="flex items-center justify-between gap-3 text-[10px] font-mono">
                      <span className="text-[#E4E4E7]">GEMINI_API_KEY •••••••••</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.16] text-[#E4E4E7]">
                        RLS Isolated
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between pt-5 mt-4 border-t border-white/[0.08]">
                <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#71717A]">
                  OBSIDIAN MODULE
                </span>
                <button
                  type="button"
                  onClick={() => onEnterApp(activeFeature.tab || activeFeature.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold tracking-tight transition-all"
                >
                  {activeFeature.action} →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vertical Obsidian Spine Connecting Upper Hero/Features to Lower Card */}
      <div
        aria-hidden="true"
        className="relative z-10 flex flex-col items-center -mt-2 mb-1"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-white/75 shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
        <div className="w-[1px] h-10 bg-gradient-to-b from-white/45 via-white/15 to-white/35" />
        <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#09090C]/90 border border-white/[0.14] text-[9px] font-semibold uppercase tracking-[0.22em] text-[#E4E4E7] backdrop-blur-md shadow-[0_0_16px_rgba(255,255,255,0.08)]">
          <IlluminatiEmblem className="w-3.5 h-3.5 text-[#F4F4F5]" />
          Illuminati
        </span>
        <div className="w-[1px] h-6 bg-gradient-to-b from-white/35 to-white/60" />
        <span className="w-1.5 h-1.5 rounded-full bg-white/85 shadow-[0_0_10px_rgba(255,255,255,0.9)]" />
      </div>

      {/* Fully 3D Rotatable Obsidian Card: Gaurav */}
      <section className="relative z-10 max-w-md mx-auto pb-16 pt-1">
        {ATM_CARDS.map((card) => (
          <RotatableAtmCard key={card.name} card={card} />
        ))}
      </section>
    </div>
  );
};
