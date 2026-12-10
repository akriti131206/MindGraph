import React, { useState, useEffect } from 'react';
import PatternWaves from './PatternWaves';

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
    name: 'AISHA',
    role: 'AI & Systems Architect',
    tier: 'BLACK TIER',
    focus: 'Neural Mesh • Knowledge Graph',
    last4: '4821',
    valid: '12/30',
    cvv: '814',
    gradient:
      'linear-gradient(135deg, rgba(18, 15, 23, 0.94) 0%, rgba(6, 6, 8, 0.97) 52%, rgba(255, 255, 255, 0.12) 100%)',
    borderClass: 'border-white/[0.12] hover:border-white/[0.28]',
    glowColor: 'rgba(255, 255, 255, 0.12)',
    accentText: 'text-[#F4F4F5]',
    badgeClass: 'bg-white/[0.06] border-white/[0.16] text-[#E4E4E7]',
    dotClass: 'text-[#E4E4E7]/80',
  },
  {
    name: 'GAURAV',
    role: 'Full-Stack & Cloud Lead',
    tier: 'OBSIDIAN TIER',
    focus: '3D Engine • Supabase Vault',
    last4: '9047',
    valid: '12/30',
    cvv: '529',
    gradient:
      'linear-gradient(135deg, rgba(18, 15, 23, 0.94) 0%, rgba(6, 6, 8, 0.97) 52%, rgba(255, 255, 255, 0.09) 100%)',
    borderClass: 'border-white/[0.12] hover:border-white/[0.28]',
    glowColor: 'rgba(255, 255, 255, 0.1)',
    accentText: 'text-[#F4F4F5]',
    badgeClass: 'bg-white/[0.06] border-white/[0.16] text-[#E4E4E7]',
    dotClass: 'text-[#E4E4E7]/80',
  },
];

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
            boxShadow: `0 24px 60px ${card.glowColor}`,
          }}
        >
          <div
            className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full blur-2xl"
            style={{
              background: `radial-gradient(circle, ${card.glowColor} 0%, rgba(0, 0, 0, 0) 70%)`,
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold tracking-[0.22em] uppercase ${card.accentText}`}>
                MindGraph
              </span>
              <span className={`text-[9px] px-2 py-0.5 rounded-full border tracking-wider ${card.badgeClass}`}>
                {card.tier}
              </span>
            </div>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={`w-5 h-5 ${card.dotClass}`}>
              <path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
              <path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
              <path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
            </svg>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="w-11 h-8 rounded-md bg-gradient-to-br from-white/75 via-zinc-300/60 to-white/40 border border-white/30 shadow-inner shrink-0" />
            <div className="text-right">
              <p className="text-xs font-semibold text-white/90">{card.role}</p>
              <p className="text-[10px] text-white/65">{card.focus}</p>
            </div>
          </div>

          <div className="relative z-10 space-y-2.5">
            <p className="font-mono text-sm sm:text-base tracking-[0.2em] text-white/95">
              •••• •••• •••• {card.last4}
            </p>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[9px] uppercase tracking-widest text-white/50">Card Holder</p>
                <p className="text-sm font-bold tracking-[0.16em] text-white">{card.name}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-widest text-white/50">Valid Thru</p>
                <p className="text-xs font-mono text-white/90">{card.valid}</p>
              </div>
            </div>
          </div>
        </div>

        {/* BACK FACE (visible when rotated 180°+) */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-2xl py-6 flex flex-col justify-between border backdrop-blur-xl ${card.borderClass}`}
          style={{
            background: card.gradient,
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            boxShadow: `0 24px 60px ${card.glowColor}`,
          }}
        >
          <div className="w-full h-10 bg-black/90 border-y border-white/10" />
          <div className="px-6 flex items-center gap-3">
            <div className="flex-1 h-8 rounded bg-white/85 flex items-center px-3">
              <span className="text-[11px] font-mono italic text-black/80">{card.name}</span>
            </div>
            <div className="px-3 py-1.5 rounded bg-black/80 border border-white/20 text-xs font-mono text-white">
              CVV {card.cvv}
            </div>
          </div>
          <div className="px-6 flex items-center justify-between text-[10px] text-white/60">
            <span>MindGraph Obsidian Network</span>
            <span>{card.tier}</span>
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
        className={`relative z-10 min-h-[78vh] flex flex-col items-center justify-center text-center max-w-3xl mx-auto space-y-6 transition-opacity duration-700 ${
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
      <section className="relative z-10 max-w-4xl mx-auto py-12 space-y-8">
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

      {/* Fully 3D Rotatable Combo-Color ATM Cards: Aisha & Gaurav */}
      <section className="relative z-10 max-w-4xl mx-auto pb-16 pt-4 grid grid-cols-1 md:grid-cols-2 gap-8">
        {ATM_CARDS.map((card) => (
          <RotatableAtmCard key={card.name} card={card} />
        ))}
      </section>
    </div>
  );
};
