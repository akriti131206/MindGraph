import React, { useState, useRef } from 'react';

interface LandingPageProps {
  onEnterApp: (initialTab?: string) => void;
}

const CONSTELLATION_NODES = [
  { id: 'sim', label: '3D Galaxy Mesh', tab: 'mesh', x: 50, y: 26, color: '#38BDF8', desc: 'Wire concepts, PDFs & endpoints in 3D space' },
  { id: 'git', label: 'Developer & Git', tab: 'developer', x: 20, y: 60, color: '#A78BFA', desc: 'Sync GitHub repos & manage developer projects' },
  { id: 'vault', label: 'Secret Key Vault', tab: 'developer', x: 80, y: 58, color: '#34D399', desc: 'Row-level-secured API tokens in Supabase' },
  { id: 'graph', label: 'Knowledge Graph', tab: 'graph', x: 50, y: 78, color: '#F472B6', desc: 'Explore connected notes & pipelines' },
];

const CONSTELLATION_EDGES = [
  ['sim', 'git'],
  ['sim', 'vault'],
  ['git', 'graph'],
  ['vault', 'graph'],
  ['sim', 'graph'],
];

const MODULES = [
  {
    id: 'mesh',
    title: '3D Galaxy Simulation',
    badge: 'Interactive Canvas',
    accent: '#38BDF8',
    summary: 'Spawn nodes, wire endpoints, and auto-arrange your entire simulation topology in one click.',
    highlights: ['Topological endpoint layout', 'Zero-grid deep-space canvas', 'Real-time pan, zoom & 3D plane'],
  },
  {
    id: 'developer',
    title: 'Developer & Git Hub',
    badge: 'Supabase + GitHub',
    accent: '#A78BFA',
    summary: 'Authenticate via Supabase, sync your GitHub repositories, or add custom Git projects.',
    highlights: ['Live GitHub repo sync', 'Manual project tracking', 'Per-user Row-Level Security'],
  },
  {
    id: 'vault',
    title: 'Encrypted Secret Vault',
    badge: 'RLS Protected',
    accent: '#34D399',
    summary: 'Upload, mask, reveal, and delete API keys and PATs scoped strictly to your Supabase user.',
    highlights: ['Masked by default', 'Provider tagging (GitHub, OpenAI)', 'Instant delete & rotation'],
  },
  {
    id: 'graph',
    title: 'Personal Knowledge Graph',
    badge: 'Local + Cloud',
    accent: '#F472B6',
    summary: 'Organize notes, PDFs, and research pipelines in a clean, distraction-free black galaxy UI.',
    highlights: ['Zero mock/fake clutter', 'Instant search & filtering', 'Custom workspace themes'],
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [activeNode, setActiveNode] = useState<string>('sim');
  const [activeModule, setActiveModule] = useState<string>('mesh');
  const cardRef = useRef<HTMLDivElement>(null);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 14, ry: nx * 14 });
  };

  const selectedNode = CONSTELLATION_NODES.find((n) => n.id === activeNode) || CONSTELLATION_NODES[0];
  const currentModule = MODULES.find((m) => m.id === activeModule) || MODULES[0];

  return (
    <div
      onMouseMove={handleHeroMouseMove}
      className="relative z-10 min-h-screen w-full overflow-x-hidden flex flex-col justify-between"
      style={{
        background: `radial-gradient(650px circle at ${mousePos.x}% ${mousePos.y}%, rgba(56, 189, 248, 0.08), transparent 60%)`,
      }}
    >
      <div className="w-full max-w-6xl mx-auto px-6 py-7 md:px-12 flex-1 flex flex-col justify-between">
        {/* Top Navigation */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8] font-bold text-sm shadow-[0_0_20px_rgba(56,189,248,0.25)]">
              M
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#F8FAFC] block leading-none">
                MindGraph
              </span>
              <span className="text-[10px] text-[#71717A] tracking-wider uppercase">
                Black Galaxy OS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onEnterApp('mesh')}
              className="hidden sm:inline-flex px-3.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-[#94A3B8] hover:text-white transition-all"
            >
              3D Simulation
            </button>
            <button
              onClick={() => onEnterApp('developer')}
              className="px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-[#F8FAFC] transition-all"
            >
              Developer &amp; Git
            </button>
            <button
              onClick={() => onEnterApp('graph')}
              className="px-4 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-black text-xs font-semibold transition-all shadow-[0_0_20px_rgba(56,189,248,0.35)]"
            >
              Launch App
            </button>
          </div>
        </header>

        {/* Hero Split Section */}
        <main className="py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-[11px] text-[#38BDF8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-pulse" />
              Interactive 3D Constellation • Supabase Ready
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-[#F8FAFC] leading-[1.08]">
              Your Mind, Code &amp;{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38BDF8] via-[#A78BFA] to-[#34D399]">
                3D Universe
              </span>
            </h1>

            <p className="text-sm md:text-base text-[#94A3B8] leading-relaxed max-w-xl">
              Connect research, wire 3D simulation endpoints, sync GitHub repositories, and guard API keys in a live Black Galaxy workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onEnterApp('graph')}
                className="px-6 py-3 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-black text-sm font-semibold transition-all shadow-[0_0_25px_rgba(56,189,248,0.35)] hover:scale-[1.02]"
              >
                Open Workspace →
              </button>
              <button
                onClick={() => onEnterApp('mesh')}
                className="px-6 py-3 rounded-xl bg-black/80 hover:bg-white/[0.08] border border-white/[0.15] text-[#F8FAFC] text-sm font-medium transition-all"
              >
                Launch 3D Simulation
              </button>
            </div>
          </div>

          {/* Right Interactive 3D Tilt Constellation Card */}
          <div className="lg:col-span-6">
            <div
              ref={cardRef}
              onMouseMove={handleCardMouseMove}
              onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
              className="relative rounded-3xl bg-[#050508]/85 border border-white/[0.1] p-5 backdrop-blur-xl transition-transform duration-150 ease-out shadow-[0_25px_80px_rgba(0,0,0,0.85)]"
              style={{
                transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-medium text-[#94A3B8]">
                  Interactive Node Preview — Hover or Click
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30">
                  Live 3D Tilt
                </span>
              </div>

              {/* Constellation SVG */}
              <div className="relative h-64 rounded-2xl bg-black/70 border border-white/[0.06] overflow-hidden">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {CONSTELLATION_EDGES.map(([aId, bId]) => {
                    const a = CONSTELLATION_NODES.find((n) => n.id === aId)!;
                    const b = CONSTELLATION_NODES.find((n) => n.id === bId)!;
                    const highlighted = activeNode === aId || activeNode === bId;
                    return (
                      <line
                        key={`${aId}-${bId}`}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={highlighted ? '#38BDF8' : 'rgba(255,255,255,0.14)'}
                        strokeWidth={highlighted ? 0.8 : 0.45}
                        strokeDasharray={highlighted ? 'none' : '1.5 1.5'}
                      />
                    );
                  })}
                  {CONSTELLATION_NODES.map((node) => {
                    const isActive = activeNode === node.id;
                    return (
                      <g
                        key={node.id}
                        className="cursor-pointer"
                        onMouseEnter={() => setActiveNode(node.id)}
                        onClick={() => onEnterApp(node.tab)}
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isActive ? 7 : 4.5}
                          fill={node.color}
                          opacity={isActive ? 0.22 : 0.1}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isActive ? 3.2 : 2.3}
                          fill={node.color}
                        />
                        <text
                          x={node.x}
                          y={node.y + 7.5}
                          textAnchor="middle"
                          fill={isActive ? '#F8FAFC' : '#94A3B8'}
                          fontSize="3.4"
                          fontWeight={isActive ? '600' : '400'}
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Active Node Info Bar */}
              <div className="mt-3 flex items-center justify-between gap-3 p-3 rounded-xl bg-black/80 border border-white/[0.08]">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: selectedNode.color }}
                    />
                    {selectedNode.label}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">{selectedNode.desc}</p>
                </div>
                <button
                  onClick={() => onEnterApp(selectedNode.tab)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-[#38BDF8] hover:text-black text-[11px] font-medium text-[#F8FAFC] transition-colors"
                >
                  Open →
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* Interactive Module Explorer */}
        <section className="pb-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Explore Workspace Modules
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {MODULES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setActiveModule(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                    activeModule === m.id
                      ? 'bg-white/[0.12] text-[#F8FAFC] border-white/[0.2]'
                      : 'bg-black/60 text-[#94A3B8] border-white/[0.06] hover:text-white'
                  }`}
                >
                  {m.title}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#050508]/85 border border-white/[0.08] backdrop-blur-xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-2">
              <span
                className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                style={{
                  color: currentModule.accent,
                  borderColor: `${currentModule.accent}44`,
                  backgroundColor: `${currentModule.accent}15`,
                }}
              >
                {currentModule.badge}
              </span>
              <h3 className="text-lg font-semibold text-[#F8FAFC]">{currentModule.title}</h3>
              <p className="text-xs md:text-sm text-[#94A3B8] leading-relaxed">
                {currentModule.summary}
              </p>
            </div>
            <div className="md:col-span-5 space-y-2">
              {currentModule.highlights.map((h) => (
                <div
                  key={h}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-black/70 border border-white/[0.06] text-xs text-[#E2E8F0]"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: currentModule.accent }}
                  />
                  {h}
                </div>
              ))}
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#71717A] border-t border-white/[0.06] pt-4">
          <span>MindGraph • 3D Black Galaxy Workspace</span>
          <span>Powered by React, Tailwind &amp; Supabase</span>
        </footer>
      </div>
    </div>
  );
};
