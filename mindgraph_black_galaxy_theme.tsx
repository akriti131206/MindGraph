import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  createContext,
  useContext,
  useCallback,
} from 'react';
import { DeveloperHub } from './src/DeveloperHub';
import { LandingPage } from './src/LandingPage';
import { AuthGate } from './src/AuthGate';
import { SubjectManager } from './src/SubjectManager';
import { SmartSearch } from './src/SmartSearch';
import { GoogleDriveSection } from './src/GoogleDriveSection';
import NeonGlyphs from './src/NeonGlyphs';
import { supabase } from './src/supabaseClient';
import { loadGraphFromSupabase, syncGraphToSupabase, deleteGraphRecord } from './src/graphSync';

// ============================================================================
// 1. INLINE SVG ICONS (REACT 18 COMPATIBLE — ZERO EXTERNAL ICON DEPENDENCIES)
// ============================================================================

const makeIcon = (paths: React.ReactNode) => ({ className = 'w-4 h-4', style, ...props }: { className?: string; style?: React.CSSProperties; [key: string]: any }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    {...props}
  >
    {paths}
  </svg>
);

const LayoutDashboard = makeIcon(<><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></>);
const Library = makeIcon(<><path d="m16 6 4 14" /><path d="M12 6v14" /><path d="M8 8v12" /><path d="M4 4v16" /></>);
const Sparkles = makeIcon(<><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /><path d="M20 3v4" /><path d="M22 5h-4" /></>);
const Search = makeIcon(<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>);
const Compass = makeIcon(<><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></>);
const FolderKanban = makeIcon(<><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" /><path d="M8 10v4" /><path d="M12 10v2" /><path d="M16 10v6" /></>);
const SettingsIcon = makeIcon(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></>);
const Plus = makeIcon(<><path d="M5 12h14" /><path d="M12 5v14" /></>);
const FileText = makeIcon(<><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></>);
const FileUp = makeIcon(<><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M12 12v6" /><path d="m15 15-3-3-3 3" /></>);
const Globe = makeIcon(<><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></>);
const Bell = makeIcon(<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>);
const ChevronLeft = makeIcon(<path d="m15 18-6-6 6-6" />);
const ChevronRight = makeIcon(<path d="m9 18 6-6-6-6" />);
const Menu = makeIcon(<><line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" /></>);
const X = makeIcon(<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>);
const Check = makeIcon(<path d="M20 6 9 17l-5-5" />);
const Copy = makeIcon(<><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>);
const Trash2 = makeIcon(<><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></>);
const Edit3 = makeIcon(<><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>);
const ZoomIn = makeIcon(<><circle cx="11" cy="11" r="8" /><line x1="21" x2="16.65" y1="21" y2="16.65" /><line x1="11" x2="11" y1="8" y2="14" /><line x1="8" x2="14" y1="11" y2="11" /></>);
const ZoomOut = makeIcon(<><circle cx="11" cy="11" r="8" /><line x1="21" x2="16.65" y1="21" y2="16.65" /><line x1="8" x2="14" y1="11" y2="11" /></>);
const RotateCcw = makeIcon(<><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></>);
const ArrowUpRight = makeIcon(<><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>);
const Grid = makeIcon(<><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></>);
const List = makeIcon(<><line x1="8" x2="21" y1="6" y2="6" /><line x1="8" x2="21" y1="12" y2="12" /><line x1="8" x2="21" y1="18" y2="18" /><line x1="3" x2="3.01" y1="6" y2="6" /><line x1="3" x2="3.01" y1="12" y2="12" /><line x1="3" x2="3.01" y1="18" y2="18" /></>);
const Send = makeIcon(<><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>);
const MessageSquarePlus = makeIcon(<><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><path d="M12 7v6" /><path d="M9 10h6" /></>);
const History = makeIcon(<><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></>);
const CheckCircle2 = makeIcon(<><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>);
const Download = makeIcon(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></>);
const RefreshCw = makeIcon(<><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></>);
const FolderPlus = makeIcon(<><path d="M12 10v6" /><path d="M9 13h6" /><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /></>);
const Link2 = makeIcon(<><path d="M9 17H7A5 5 0 0 1 7 7h2" /><path d="M15 7h2a5 5 0 1 1 0 10h-2" /><line x1="8" x2="16" y1="12" y2="12" /></>);
const User = makeIcon(<><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>);
const Palette = makeIcon(<><circle cx="13.5" cy="6.5" r=".5" fill="currentColor" /><circle cx="17.5" cy="10.5" r=".5" fill="currentColor" /><circle cx="8.5" cy="7.5" r=".5" fill="currentColor" /><circle cx="6.5" cy="12.5" r=".5" fill="currentColor" /><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" /></>);
const AlertTriangle = makeIcon(<><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4" /><path d="M12 17h.01" /></>);
const Play = makeIcon(<polygon points="6 3 20 12 6 21 6 3" />);
const Cpu = makeIcon(<><rect width="16" height="16" x="4" y="4" rx="2" /><rect width="6" height="6" x="9" y="9" rx="1" /><path d="M15 2v2" /><path d="M15 20v2" /><path d="M2 15h2" /><path d="M2 9h2" /><path d="M20 15h2" /><path d="M20 9h2" /><path d="M9 2v2" /><path d="M9 20v2" /></>);
const Orbit = makeIcon(<><circle cx="12" cy="12" r="3" /><circle cx="19" cy="5" r="2" /><circle cx="5" cy="19" r="2" /><path d="M10.4 21.9a10 10 0 0 0 9.941-15.416" /><path d="M13.5 2.1a10 10 0 0 0-9.841 15.416" /></>);
const Radio = makeIcon(<><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" /><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" /><circle cx="12" cy="12" r="2" /><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" /><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19" /></>);
const ScanLine = makeIcon(<><path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" /><path d="M7 12h10" /></>);
const Activity = makeIcon(<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />);
const Wand2 = makeIcon(<><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z" /><path d="m14 7 3 3" /><path d="M5 6v4" /><path d="M19 14v4" /><path d="M10 2v2" /><path d="M7 8H3" /><path d="M21 16h-4" /></>);

// ============================================================================
// 2. CONSTANTS, BLACK GALAXY THEME PRESETS & SAMPLE DATA
// ============================================================================

const STORAGE_KEY = 'mindgraph_black_galaxy_v2';

const SUBJECT_PALETTE = ['#A78BFA', '#38BDF8', '#34D399', '#F472B6', '#F59E0B', '#E4E4E7', '#FB7185', '#818CF8', '#2DD4BF'];

const INITIAL_SUBJECTS = [];

const hashColorFor = (name = '') => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return SUBJECT_PALETTE[h % SUBJECT_PALETTE.length];
};

const getCategoryMeta = (name, subjects = []) => {
  const found = (subjects || []).find((s) => s.name === name);
  const color = found?.color || hashColorFor(name || 'General');
  return {
    name: name || 'Uncategorized',
    color,
    glow: `${color}55`,
    bg: `${color}1A`,
    border: `${color}44`,
    icon: found?.icon || '📚',
  };
};

const ACCENT_PRESETS = {
  starlight: { name: 'Starlight Silver & Ice', primary: '#F8FAFC', secondary: '#38BDF8', glow: 'rgba(56,189,248,0.28)' },
  'event-horizon': { name: 'Event Horizon Gold & Cyan', primary: '#F59E0B', secondary: '#38BDF8', glow: 'rgba(245,158,11,0.28)' },
  nebula: { name: 'Dark Nebula Violet & Cyan', primary: '#A78BFA', secondary: '#38BDF8', glow: 'rgba(167,139,250,0.28)' },
};

const SAMPLE_PAPERS = [];

const SUGGESTED_QUESTIONS = [];

const INITIAL_KNOWLEDGE_ITEMS = [];

const INITIAL_MESH_NODES = [];

const INITIAL_MESH_WIRES = [];

const INITIAL_DISCOVERIES = [];

const INITIAL_COLLECTIONS = [];

const INITIAL_CONVERSATIONS = [];

const INITIAL_SETTINGS = {
  profile: {
    name: 'Akriti Sharma',
    role: 'AI Systems Researcher & Founder',
    email: 'akriti@mindgraph.ai',
    bio: 'Building connected personal knowledge constellations and neural retrieval pipelines.'
  },
  appearance: {
    accent: 'starlight',
    bgMode: 'deep-galaxy', // 'deep-galaxy' | 'event-horizon' | 'pure-void'
  },
  notifications: {
    aiSuggestions: true,
    weeklyDigest: true,
    forgottenNotes: true,
    simulationAlerts: true
  }
};

// ============================================================================
// 3. SERVICE LAYER (LOCALSTORAGE PERSISTENCE + SIMULATED LOCAL RAG)
// ============================================================================

const getDefaultState = () => ({
  knowledgeItems: INITIAL_KNOWLEDGE_ITEMS,
  subjects: INITIAL_SUBJECTS,
  meshNodes: INITIAL_MESH_NODES,
  meshWires: INITIAL_MESH_WIRES,
  discoveries: INITIAL_DISCOVERIES,
  collections: INITIAL_COLLECTIONS,
  conversations: INITIAL_CONVERSATIONS,
  searchHistory: [],
  settings: INITIAL_SETTINGS
});

const mindGraphService = {
  load() {
    try {
      localStorage.removeItem('mindgraph_black_galaxy_v1');
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const defaults = getDefaultState();
      return {
        ...defaults,
        ...parsed,
        settings: {
          ...defaults.settings,
          ...(parsed.settings || {}),
          profile: { ...defaults.settings.profile, ...(parsed.settings?.profile || {}) },
          appearance: { ...defaults.settings.appearance, ...(parsed.settings?.appearance || {}) },
          notifications: { ...defaults.settings.notifications, ...(parsed.settings?.notifications || {}) }
        }
      };
    } catch {
      return getDefaultState();
    }
  },

  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  },

  reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    return getDefaultState();
  },

  queryLocalRag(question, items = [], meshNodes = []) {
    const q = (question || '').toLowerCase();
    const tokens = q.split(/\W+/).filter((t) => t.length > 2);

    const scored = items
      .map((item) => {
        const hay = `${item.title} ${item.category} ${item.summary} ${item.content} ${(item.tags || []).join(' ')}`.toLowerCase();
        let score = 0;
        tokens.forEach((t) => {
          if (item.title.toLowerCase().includes(t)) score += 4;
          if (item.category.toLowerCase().includes(t)) score += 3;
          if (hay.includes(t)) score += 1;
        });
        return { item, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const topItems = scored.length > 0 ? scored.map((s) => s.item) : items.slice(0, 2);
    const conceptStars = meshNodes.filter((n) => n.type === 'CONCEPT').map((n) => n.label);

    if (q.includes('study next') || q.includes('gap')) {
      return {
        content: `Based on your current constellation (${conceptStars.slice(0, 5).join(', ')}), here are high-leverage concepts to explore next:\n\n• **Reinforcement Learning & RLHF** — bridges your Neural Networks and Transformers notes.\n• **GraphRAG & Hybrid Vector Indexing** — extends your Knowledge Graph Architecture PDF.\n• **Autonomous Optical Navigation** — deepens your Space Exploration research.`,
        sources: topItems.map((i) => i.id)
      };
    }

    if (q.includes('summari')) {
      const bullets = topItems.map((i) => `• **${i.title}** (${i.sourceType}): ${i.summary}`).join('\n');
      return {
        content: `Here is a concise synthesis of your most relevant documents:\n\n${bullets}`,
        sources: topItems.map((i) => i.id)
      };
    }

    const refs = topItems.map((i) => `• **${i.title}** — ${i.summary}`).join('\n');
    return {
      content: `Synthesized from your MindGraph workspace (${items.length} items, ${conceptStars.length} concept stars):\n\n${refs}\n\nYou can also wire these sources directly on the **Galaxy Mesh** to discover new concept bridges.`,
      sources: topItems.map((i) => i.id)
    };
  }
};

// ============================================================================
// 4. INTERACTIVE BLACK GALAXY BACKDROP (HTML5 CANVAS ON #000000 PURE VOID)
// ============================================================================

const BlackGalaxyBackdrop = ({ mode = 'deep-galaxy', accentKey = 'starlight' }) => {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    const handleMouseMove = (e) => {
      mouseRef.current.tx = e.clientX / Math.max(1, width);
      mouseRef.current.ty = e.clientY / Math.max(1, height);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);

    // Generate 340 multi-depth stars (ultra-black & obsidian monochrome starlight)
    const starColors = ['#FFFFFF', '#E4E4E7', '#A1A1AA', '#71717A', '#D4D4D8'];
    const stars = Array.from({ length: 340 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.2 + Math.random() * 0.9, // depth factor for parallax
      r: Math.random() < 0.14 ? 1.5 + Math.random() * 0.8 : 0.45 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.4,
      color: starColors[i % starColors.length],
      vx: (Math.random() - 0.5) * 0.000018,
      vy: (Math.random() - 0.5) * 0.000018
    }));

    // Orbiting accretion particles for Event Horizon mode
    const orbiters = Array.from({ length: 140 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 135 + Math.random() * 190,
      speed: 0.0012 + Math.random() * 0.0028,
      size: 0.7 + Math.random() * 1.3,
      tilt: 0.34 + Math.random() * 0.08
    }));

    const accentRgb =
      accentKey === 'event-horizon'
        ? { c1: [161, 161, 170], c2: [82, 82, 91] }
        : accentKey === 'nebula'
        ? { c1: [113, 113, 122], c2: [63, 63, 70] }
        : { c1: [212, 212, 216], c2: [113, 113, 122] };

    const render = (time) => {
      const t = time * 0.001;
      mouseRef.current.x += (mouseRef.current.tx - mouseRef.current.x) * 0.04;
      mouseRef.current.y += (mouseRef.current.ty - mouseRef.current.y) * 0.04;

      const mx = (mouseRef.current.x - 0.5) * 34;
      const my = (mouseRef.current.y - 0.5) * 24;

      // Pure pitch-black cosmic void
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      if (mode === 'pure-void') {
        // Ultra-minimal matte black with sparse, faint distant stars
        for (let i = 0; i < 85; i++) {
          const s = stars[i];
          const sx = (s.x * width - mx * s.z * 0.3 + width) % width;
          const sy = (s.y * height - my * s.z * 0.3 + height) % height;
          const alpha = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
          ctx.fillStyle = `rgba(248, 250, 252, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        animId = requestAnimationFrame(render);
        return;
      }

      if (mode === 'event-horizon') {
        const cx = width * 0.54 - mx * 0.6;
        const cy = height * 0.52 - my * 0.6;
        const ringR = Math.min(width, height) * 0.22;

        // Subtle gravitational lensing aura
        const halo = ctx.createRadialGradient(cx, cy, ringR * 0.68, cx, cy, ringR * 2.15);
        halo.addColorStop(0, 'rgba(0, 0, 0, 1)');
        halo.addColorStop(0.32, `rgba(${accentRgb.c1.join(',')}, 0.18)`);
        halo.addColorStop(0.55, `rgba(${accentRgb.c2.join(',')}, 0.08)`);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, width, height);

        // Background stars
        for (let i = 0; i < 190; i++) {
          const s = stars[i];
          const sx = (s.x * width - mx * s.z * 0.45 + width) % width;
          const sy = (s.y * height - my * s.z * 0.45 + height) % height;
          const alpha = 0.22 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Tilted accretion disk particles
        orbiters.forEach((p, idx) => {
          p.angle += p.speed;
          const ox = cx + Math.cos(p.angle) * p.radius;
          const oy = cy + Math.sin(p.angle) * p.radius * p.tilt;
          const depthAlpha = 0.2 + 0.55 * ((Math.sin(p.angle) + 1) * 0.5);
          ctx.fillStyle =
            idx % 3 === 0
              ? `rgba(${accentRgb.c2.join(',')}, ${depthAlpha})`
              : `rgba(${accentRgb.c1.join(',')}, ${depthAlpha})`;
          ctx.beginPath();
          ctx.arc(ox, oy, p.size, 0, Math.PI * 2);
          ctx.fill();
        });

        // Dark event horizon singularity core + thin photon ring
        ctx.beginPath();
        ctx.arc(cx, cy, ringR * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = '#000000';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = `rgba(${accentRgb.c1.join(',')}, 0.42)`;
        ctx.stroke();

        animId = requestAnimationFrame(render);
        return;
      }

      // DEFAULT: 'deep-galaxy' — Subtle spiral core glow + dark nebula veil + 340 parallax twinkling stars
      const gx = width * 0.58 - mx * 0.8;
      const gy = height * 0.46 - my * 0.8;

      const coreGlow = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.max(width, height) * 0.52);
      coreGlow.addColorStop(0, `rgba(${accentRgb.c1.join(',')}, 0.085)`);
      coreGlow.addColorStop(0.35, `rgba(${accentRgb.c2.join(',')}, 0.045)`);
      coreGlow.addColorStop(0.7, 'rgba(15, 23, 42, 0.03)');
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, width, height);

      // Secondary subtle obsidian veil on opposite quadrant
      const veil = ctx.createRadialGradient(width * 0.22 + mx * 0.5, height * 0.78 + my * 0.5, 5, width * 0.22, height * 0.78, width * 0.42);
      veil.addColorStop(0, 'rgba(113, 113, 122, 0.035)');
      veil.addColorStop(0.6, 'rgba(39, 39, 42, 0.02)');
      veil.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, width, height);

      // Interactive 3D neural constellation with mouse yaw/pitch, dynamic edges & cursor pull
      const cx = width * 0.5;
      const cy = height * 0.5;
      const yaw = (mouseRef.current.x - 0.5) * 0.9 + t * 0.06;
      const pitch = (mouseRef.current.y - 0.5) * 0.6;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const cursorPxX = mouseRef.current.x * width;
      const cursorPxY = mouseRef.current.y * height;

      const projected = [];
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= 0.0014;
        if (s.z <= 0.04) s.z = 1;

        // 3D sphere/cloud coordinates centered at origin
        const x0 = (s.x - 0.5) * 1.4;
        const y0 = (s.y - 0.5) * 1.4;
        const z0 = s.z - 0.5;

        // Rotate around Y (yaw) and X (pitch)
        const x1 = x0 * cosY - z0 * sinY;
        const z1 = x0 * sinY + z0 * cosY;
        const y2 = y0 * cosP - z1 * sinP;
        const z2 = y0 * sinP + z1 * cosP;

        const depth = z2 + 1.05;
        if (depth <= 0.12) continue;

        const perspective = 1 / depth;
        let sx = cx + x1 * width * 0.55 * perspective;
        let sy = cy + y2 * height * 0.55 * perspective;

        // Interactive cursor magnetic pull on nearby 3D stars
        const dxC = cursorPxX - sx;
        const dyC = cursorPxY - sy;
        const distC = Math.hypot(dxC, dyC);
        if (distC < 160 && distC > 1) {
          const pull = (1 - distC / 160) * 18;
          sx += (dxC / distC) * pull;
          sy += (dyC / distC) * pull;
        }

        if (sx < -30 || sx > width + 30 || sy < -30 || sy > height + 30) continue;

        const depthAlpha = Math.min(1, Math.max(0.12, (1.4 - depth) * 1.1));
        const twinkle = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        const radius = Math.max(0.5, s.r * perspective * 0.9);

        if (i < 95) {
          projected.push({ sx, sy, depthAlpha, distC });
        }

        ctx.globalAlpha = twinkle * depthAlpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw dynamic 3D constellation lines between nearby foreground nodes & cursor
      ctx.lineWidth = 0.8;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        if (a.distC < 170) {
          ctx.globalAlpha = (1 - a.distC / 170) * 0.45;
          ctx.strokeStyle = `rgba(${accentRgb.c2.join(',')}, 0.85)`;
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(cursorPxX, cursorPxY);
          ctx.stroke();
        }
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const d = Math.hypot(a.sx - b.sx, a.sy - b.sy);
          if (d < 105) {
            ctx.globalAlpha = (1 - d / 105) * 0.22 * Math.min(a.depthAlpha, b.depthAlpha);
            ctx.strokeStyle = `rgba(${accentRgb.c1.join(',')}, 0.7)`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [mode, accentKey]);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />;
};

// ============================================================================
// 5. WORKSPACE CONTEXT
// ============================================================================

const WorkspaceContext = createContext(null);
const useWorkspace = () => useContext(WorkspaceContext);

// ============================================================================
// 6. SHARED UI COMPONENTS (BLACK GALAXY MATTE GLASS)
// ============================================================================

const MindGraphLogo = ({ size = 26, accent = '#F8FAFC' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="shrink-0">
    <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="#06060A" stroke="rgba(255,255,255,0.14)" strokeWidth="1.4" />
    <path d="M9 21L16 9.5L23 21" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 21L23 21" stroke="#38BDF8" strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity="0.85" />
    <circle cx="16" cy="9.5" r="2.6" fill={accent} />
    <circle cx="9" cy="21" r="2.3" fill="#38BDF8" />
    <circle cx="23" cy="21" r="2.3" fill="#A78BFA" />
  </svg>
);

const CategoryBadge = ({ category }) => {
  const { state } = useWorkspace();
  const meta = getCategoryMeta(category, state?.subjects);
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap"
      style={{ backgroundColor: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {category || 'Uncategorized'}
    </span>
  );
};

const SourceBadge = ({ type }) => {
  const icon =
    type === 'PDF' ? <FileUp className="w-3 h-3 text-[#F472B6]" /> :
    type === 'URL' ? <Globe className="w-3 h-3 text-[#38BDF8]" /> :
    <FileText className="w-3 h-3 text-[#E2E8F0]" />;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white/[0.04] text-[#CBD5E1] border border-white/[0.08]">
      {icon}
      {type}
    </span>
  );
};

const formatDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return 'Recent';
  }
};

const ConfirmationDialog = ({ open, title, description, confirmLabel = 'Delete', onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-md rounded-2xl bg-[#0B0B10] border border-white/[0.1] p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
            <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-white/[0.08]">
          <button onClick={onCancel} className="px-3.5 py-1.5 rounded-lg text-xs text-[#94A3B8] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08]">Cancel</button>
          <button onClick={onConfirm} className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-red-500 hover:bg-red-600 text-white">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
};

const ToastContainer = ({ toasts, onDismiss }) => (
  <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
    {toasts.map((t) => (
      <div
        key={t.id}
        className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#0B0B10]/95 backdrop-blur-xl border border-white/[0.12] shadow-2xl text-xs text-[#F8FAFC]"
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: t.type === 'warning' ? '#F59E0B' : '#38BDF8' }} />
        <span className="flex-1">{t.message}</span>
        <button onClick={() => onDismiss(t.id)} className="text-[#94A3B8] hover:text-white"><X className="w-3.5 h-3.5" /></button>
      </div>
    ))}
  </div>
);

// ============================================================================
// 7. HIGH-CRAFT CUSTOM SVG ANALYTICS CHARTS (BLACK GALAXY MONOCHROME + ACCENTS)
// ============================================================================

const KnowledgeDonutChart = ({ items, subjects = [], onAddKnowledge, onAddSubject }) => {
  const [hovered, setHovered] = useState(null);
  const total = items.length;

  if (total === 0) {
    return (
      <div className="py-5 text-center space-y-2.5">
        <p className="text-xs font-medium text-[#E4E4E7]">No knowledge items yet</p>
        <p className="text-[11px] text-[#71717A]">
          Add your first note, PDF, or subject to see live distribution.
        </p>
        <div className="flex items-center justify-center gap-2 pt-1">
          {onAddKnowledge && (
            <button
              onClick={onAddKnowledge}
              className="px-3 py-1.5 rounded-lg bg-[#F4F4F5] text-[#050507] text-[11px] font-semibold hover:bg-white"
            >
              + Add Knowledge
            </button>
          )}
          {onAddSubject && (
            <button
              onClick={onAddSubject}
              className="px-3 py-1.5 rounded-lg bg-black border border-white/[0.14] text-[#E4E4E7] text-[11px] hover:border-white/[0.3]"
            >
              + Add Subject
            </button>
          )}
        </div>
      </div>
    );
  }

  // Group items dynamically by their actual subject/category
  const countsMap = {};
  items.forEach((it) => {
    const key = (it.category || 'Uncategorized').trim();
    countsMap[key] = (countsMap[key] || 0) + 1;
  });

  const entries = Object.entries(countsMap)
    .map(([name, rawCount]) => {
      const count = Number(rawCount);
      const meta = getCategoryMeta(name, subjects);
      const pct = Math.round((count / total) * 100);
      return { name, count, pct, color: meta.color };
    })
    .sort((a, b) => b.count - a.count);

  const r = 46;
  const c = 2 * Math.PI * r;
  let runningOffset = 0;

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between gap-4">
        <svg width="132" height="132" viewBox="0 0 132 132" className="shrink-0">
          <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="17" />
          {entries.map((seg) => {
            const segLen = (seg.count / total) * c;
            const dashOffset = -runningOffset;
            runningOffset += segLen;
            const isHovered = hovered?.name === seg.name;
            return (
              <circle
                key={seg.name}
                cx="66"
                cy="66"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 20 : 17}
                strokeDasharray={`${Math.max(1, segLen - 3)} ${c}`}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 66 66)"
                className="cursor-pointer transition-all duration-150"
                opacity={hovered && !isHovered ? 0.45 : 1}
                onMouseEnter={() => setHovered(seg)}
                onMouseLeave={() => setHovered(null)}
              />
            );
          })}
          <text x="66" y="61" textAnchor="middle" fill="#F8FAFC" fontSize="17" fontWeight="700">
            {hovered ? `${hovered.pct}%` : total}
          </text>
          <text x="66" y="77" textAnchor="middle" fill="#94A3B8" fontSize="9">
            {hovered ? hovered.name.slice(0, 12) : 'ITEMS'}
          </text>
        </svg>

        <div className="space-y-2 flex-1 min-w-0 max-h-36 overflow-y-auto pr-1">
          {entries.map((seg) => (
            <div
              key={seg.name}
              onMouseEnter={() => setHovered(seg)}
              onMouseLeave={() => setHovered(null)}
              className="pl-2.5 cursor-pointer transition-opacity"
              style={{
                borderLeft: `2px solid ${seg.color}`,
                opacity: hovered && hovered.name !== seg.name ? 0.5 : 1,
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[#F8FAFC] leading-none">{seg.pct}%</p>
                <span className="text-[10px] text-[#71717A]">{seg.count} items</span>
              </div>
              <p className="text-[11px] text-[#94A3B8] mt-0.5 truncate">{seg.name}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-[10px] text-[#71717A]">
        <span>{entries.length} active {entries.length === 1 ? 'subject' : 'subjects'}</span>
        <span>Top: {entries[0]?.name}</span>
      </div>
    </div>
  );
};

const NeuralResonanceWaveform = ({ nodeCount, wireCount }) => {
  const bars = [
    22, 34, 48, 28, 56, 42, 64, 30, 52, 72, 46, 38, 60, 48, 76, 54, 40, 66,
    58, 44, 70, 36, 50, 62, 42, 54, 38, 64, 46, 32, 58, 40, 48, 28, 36, 24
  ];
  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#94A3B8]">{nodeCount} Nodes • {wireCount} Energy Wires</span>
        <span className="text-[#38BDF8] font-medium">28% Partial</span>
      </div>
      <div className="h-20 flex items-center justify-between gap-[3px] px-1">
        {bars.map((h, idx) => {
          const isStarlight = idx < 22;
          const isCyan = idx >= 22 && idx < 31;
          return (
            <div
              key={idx}
              className="flex-1 rounded-full transition-all duration-300"
              style={{
                height: `${h}%`,
                background: isStarlight
                  ? 'linear-gradient(180deg, #F8FAFC 0%, #64748B 100%)'
                  : isCyan
                  ? 'linear-gradient(180deg, #38BDF8 0%, #0284C7 100%)'
                  : '#27272A'
              }}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-between pt-1">
        <div className="border-l-2 border-[#E2E8F0] pl-2">
          <p className="text-sm font-semibold text-[#F8FAFC] leading-none">61%</p>
          <p className="text-[10px] text-[#94A3B8] mt-0.5">Connected</p>
        </div>
        <div className="border-l-2 border-[#3F3F46] pl-2">
          <p className="text-sm font-semibold text-[#F8FAFC] leading-none">11%</p>
          <p className="text-[10px] text-[#94A3B8] mt-0.5">Isolated</p>
        </div>
      </div>
    </div>
  );
};

const IngestionVelocityChart = () => {
  const days = [
    { label: 'Sun', val: 58 },
    { label: 'Mon', val: 48 },
    { label: 'Tue', val: 66 },
    { label: 'Wed', val: 94 },
    { label: 'Thu', val: 76 }
  ];
  return (
    <div className="pt-2">
      <svg width="100%" height="122" viewBox="0 0 260 122">
        <defs>
          <pattern id="bgBarTrack" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
          </pattern>
          <linearGradient id="starlightBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>
        {days.map((d, i) => {
          const x = 14 + i * 50;
          const barH = (d.val / 100) * 92;
          const y = 98 - barH;
          return (
            <g key={d.label}>
              <rect x={x} y="6" width="32" height="92" rx="6" fill="url(#bgBarTrack)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <rect x={x} y={y} width="32" height={barH} rx="6" fill="url(#starlightBarGrad)" />
              <text x={x + 16} y="114" textAnchor="middle" fill="#94A3B8" fontSize="10">{d.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ============================================================================
// 8. HERO FEATURE: GALAXY MESH (DEEP-SPACE BLACK PLANE MESH & SIMULATION)
// ============================================================================

const NODE_WIDTH = 228;
const NODE_HEIGHT_MAP = {
  PDF_INPUT: 174,
  URL_INPUT: 136,
  NOTE_INPUT: 136,
  EFFECT_EXTRACT: 132,
  EFFECT_SUMMARIZE: 132,
  EFFECT_LINK: 132,
  EFFECT_VECTOR: 132,
  CONCEPT: 86
};

const GalaxyMeshPage = ({ autoSpawnPdf, onClearAutoSpawn, onAskConcept }) => {
  const {
    state,
    updateMeshNode,
    addMeshNode,
    deleteMeshNode,
    addMeshWire,
    deleteMeshWire,
    addKnowledgeItem,
    addToast
  } = useWorkspace();

  const [viewMode, setViewMode] = useState('3d');
  const [transform, setTransform] = useState({ x: 25, y: 20, scale: 0.85 });
  const [selectedNodeId, setSelectedNodeId] = useState('m-pdf-1');
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });
  const [draggingNodeId, setDraggingNodeId] = useState(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const canvasWrapRef = useRef(null);

  const [wiringFrom, setWiringFrom] = useState(null);
  const [wireCursor, setWireCursor] = useState({ x: 0, y: 0 });

  const [simRunning, setSimRunning] = useState(false);
  const [activeNodeIds, setActiveNodeIds] = useState([]);
  const [activeWireIds, setActiveWireIds] = useState([]);
  const [simLogs, setSimLogs] = useState([
    'Black Galaxy Mesh initialized. Drag Output (right) → Input (left) ports to wire effects.'
  ]);

  const fileInputRef = useRef(null);
  const [uploadTargetNodeId, setUploadTargetNodeId] = useState(null);
  const [suggestedBridges, setSuggestedBridges] = useState([]);
  const [loadingBridges, setLoadingBridges] = useState(false);

  const findBridges = async () => {
    setLoadingBridges(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess?.session?.access_token;
      if (!token) {
        addToast('Sign in to fetch graph bridges.', 'error');
        return;
      }
      const res = await fetch('/api/graph/bridges', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Failed to find bridges', 'error');
        return;
      }
      setSuggestedBridges(data.bridges || []);
      if (!(data.bridges || []).length) {
        addToast('No new unlinked bridges found yet.');
      }
    } catch (err) {
      addToast(err?.message || 'Bridge lookup failed', 'error');
    } finally {
      setLoadingBridges(false);
    }
  };

  useEffect(() => {
    if (autoSpawnPdf) {
      const id = spawnNode('PDF_INPUT');
      setSelectedNodeId(id);
      onClearAutoSpawn?.();
    }
  }, [autoSpawnPdf]);

  const selectedNode = useMemo(
    () => state.meshNodes.find((n) => n.id === selectedNodeId) || null,
    [state.meshNodes, selectedNodeId]
  );

  const screenToMesh = useCallback(
    (clientX, clientY) => {
      const rect = canvasWrapRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - transform.x) / transform.scale,
        y: (clientY - rect.top - transform.y) / transform.scale
      };
    },
    [transform]
  );

  const getPortPos = (node, side) => {
    const h = NODE_HEIGHT_MAP[node.type] || 120;
    return {
      x: side === 'left' ? node.x : node.x + NODE_WIDTH,
      y: node.y + h / 2
    };
  };

  const spawnNode = (type) => {
    const id = `m-${type.toLowerCase()}-${Date.now()}`;
    const offset = (state.meshNodes.length % 5) * 32;
    const base = { id, type, x: 160 + offset, y: 120 + offset };
    let node;
    if (type === 'PDF_INPUT') {
      node = {
        ...base,
        label: 'Virtual PDF Scanner',
        data: { fileName: 'Drop_or_Load_Paper.pdf', title: 'New PDF Scanner', fileSize: 'Ready', pages: 0, category: 'Artificial Intelligence', scanning: false, extractedConcepts: ['Quantum Embeddings', 'Graph Attention'] }
      };
    } else if (type === 'URL_INPUT') {
      node = { ...base, label: 'Web Portal Harvester', data: { url: 'https://arxiv.org/abs/2601.042', title: 'ArXiv Research Portal', category: 'Computer Science' } };
    } else if (type === 'NOTE_INPUT') {
      node = { ...base, label: 'Thought Crystal', data: { title: 'New Cosmic Idea', snippet: 'Synthesizing cross-domain neural architectures...', category: 'Personal Ideas' } };
    } else if (type === 'EFFECT_EXTRACT') {
      node = { ...base, label: 'Concept Extractor', data: { depth: 3, output: 'Standby' } };
    } else if (type === 'EFFECT_SUMMARIZE') {
      node = { ...base, label: 'Neural Summarizer', data: { mode: 'Concise', output: 'Standby' } };
    } else if (type === 'EFFECT_LINK') {
      node = { ...base, label: 'Constellation Linker', data: { threshold: 0.75, output: 'Standby' } };
    } else if (type === 'EFFECT_VECTOR') {
      node = { ...base, label: 'Vector Embedder', data: { dimensions: 1536, output: 'Standby' } };
    } else {
      node = { ...base, label: `Concept Star ${state.meshNodes.length + 1}`, data: { category: 'Artificial Intelligence', description: 'Custom concept star spawned on the Galaxy Mesh.' } };
    }
    addMeshNode(node);
    setSelectedNodeId(id);
    return id;
  };

  const [fetchingUrl, setFetchingUrl] = useState(false);

  const fetchUrlIntoNode = async (node) => {
    const targetUrl = String(node?.data?.url || '').trim();
    if (!targetUrl) {
      addToast('Enter a valid http(s) URL first.', 'warning');
      return;
    }
    setFetchingUrl(true);
    try {
      const res = await fetch('/api/graph/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Failed to fetch URL', 'error');
        return;
      }
      updateMeshNode(node.id, {
        data: {
          ...node.data,
          url: data.url,
          title: data.title || node.data?.title,
          description: data.description || '',
          content: data.content || '',
          extractedConcepts: data.keywords || [],
        },
      });
      addKnowledgeItem({
        title: data.title || targetUrl,
        sourceType: 'URL',
        url: data.url,
        category: node.data?.category || 'Computer Science',
        tags: ['web-harvest', ...(data.keywords || []).slice(0, 3).map((k) => k.toLowerCase())],
        author: state.settings.profile.name,
        summary: data.description || `Harvested from ${data.url}`,
        content: data.content || data.description || '',
        concepts: data.keywords || [],
      });
      setSimLogs((prev) => [`🌐 Harvested "${data.title}" (${(data.content || '').length} chars) via /api/graph/fetch-url`, ...prev].slice(0, 12));
      addToast(`Harvested "${data.title}"!`);
    } catch (err) {
      addToast(err?.message || 'URL fetch failed', 'error');
    } finally {
      setFetchingUrl(false);
    }
  };

  const runSimulation = async (triggerSourceId = null) => {
    if (simRunning) return;
    setSimRunning(true);
    setActiveNodeIds([]);
    setActiveWireIds([]);

    const sources = triggerSourceId
      ? state.meshNodes.filter((n) => n.id === triggerSourceId)
      : state.meshNodes.filter((n) => n.type.endsWith('_INPUT'));

    if (sources.length === 0) {
      addToast('Add a Virtual PDF, URL, or Note source node to run simulation.', 'warning');
      setSimRunning(false);
      return;
    }

    const log = (msg) => setSimLogs((prev) => [msg, ...prev].slice(0, 12));
    log(`⚡ Pipeline started from ${sources.map((s) => s.label).join(', ')}...`);

    const stage1Nodes = sources.map((s) => s.id);
    setActiveNodeIds(stage1Nodes);

    const w1 = state.meshWires.filter((w) => stage1Nodes.includes(w.source));
    const stage2Nodes = Array.from(new Set(w1.map((w) => w.target)));
    const w2 = state.meshWires.filter((w) => stage2Nodes.includes(w.source));
    const stage3Nodes = Array.from(new Set(w2.map((w) => w.target)));

    setTimeout(() => {
      setActiveWireIds(w1.map((w) => w.id));
      setActiveNodeIds((prev) => [...prev, ...stage2Nodes]);
    }, 250);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess?.session?.access_token || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/graph/execute-pipeline', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sourceNodes: sources,
          wires: state.meshWires,
          allNodes: state.meshNodes,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Pipeline execution failed');
      }

      setActiveWireIds([...w1.map((w) => w.id), ...w2.map((w) => w.id)]);
      setActiveNodeIds((prev) => [...new Set([...prev, ...stage2Nodes, ...stage3Nodes])]);

      // Apply any server-harvested source updates (e.g., URL_INPUT)
      if (result.sourceUpdates) {
        Object.entries(result.sourceUpdates).forEach(([nid, patch]: [string, any]) => {
          const existing = state.meshNodes.find((n) => n.id === nid);
          if (existing) {
            updateMeshNode(nid, { data: { ...existing.data, ...patch } });
          }
        });
      }

      // Apply real outputs to energized effect nodes
      if (result.effectOutputs) {
        Object.entries(result.effectOutputs).forEach(([eid, out]: [string, any]) => {
          const existing = state.meshNodes.find((n) => n.id === eid);
          if (existing) {
            updateMeshNode(eid, { data: { ...existing.data, output: out.output } });
          }
        });
      }

      // Spawn real Concept Stars & wires returned by EFFECT_LINK
      if (Array.isArray(result.spawnedNodes)) {
        result.spawnedNodes.forEach((n) => addMeshNode(n));
      }
      if (Array.isArray(result.spawnedWires)) {
        result.spawnedWires.forEach((w) => addMeshWire(w.source, w.target, w.color || '#38BDF8'));
      }

      if (Array.isArray(result.logs)) {
        result.logs.forEach((m) => log(m));
      }
      log(`✅ Pipeline complete [${result.mode}]. ${result.energizedCount || stage1Nodes.length} nodes energized.`);
      addToast(`Galaxy Mesh pipeline complete (${result.mode})!`);
    } catch (err) {
      log(`❌ Pipeline error: ${err?.message || 'Unknown error'}`);
      addToast(err?.message || 'Pipeline execution failed', 'error');
    } finally {
      setTimeout(() => {
        setSimRunning(false);
        setActiveNodeIds([]);
        setActiveWireIds([]);
      }, 900);
    }
  };

  const handleVirtualPdfFile = async (nodeId, file) => {
    if (!file) return;
    const target = state.meshNodes.find((n) => n.id === nodeId);
    if (!target) return;
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
    const sizeStr = `${(file.size / 1024).toFixed(1)} KB`;
    const pages = Math.max(1, Math.min(48, Math.round(file.size / 12000)));

    let extractedText = '';
    try {
      const isTextLike = /\.(txt|md|csv|json)$/i.test(file.name) || file.type.startsWith('text/');
      if (isTextLike) {
        extractedText = (await file.text()).slice(0, 12000);
      } else {
        // Basic readable text extraction for local PDFs
        const raw = await file.text();
        const matches = raw.match(/[A-Za-z0-9 ,.;:!?'"()-]{16,}/g) || [];
        extractedText = matches.slice(0, 80).join(' ').slice(0, 6000);
      }
    } catch {
      extractedText = '';
    }

    const contentBody =
      extractedText.trim() ||
      `Document "${file.name}" (${sizeStr}) loaded into the MindGraph Galaxy Mesh.`;

    updateMeshNode(nodeId, {
      data: {
        ...target.data,
        fileName: file.name,
        title: cleanTitle,
        fileSize: sizeStr,
        pages,
        scanning: true,
        content: contentBody,
      },
    });
    addKnowledgeItem({
      title: cleanTitle,
      sourceType: 'PDF',
      fileName: file.name,
      fileSize: sizeStr,
      pages,
      category: target.data.category || 'Artificial Intelligence',
      tags: ['galaxy-scan', 'pdf'],
      author: state.settings.profile.name,
      summary: contentBody.slice(0, 200),
      content: contentBody,
      concepts: [],
    });
    setTimeout(() => {
      updateMeshNode(nodeId, {
        data: {
          ...target.data,
          fileName: file.name,
          title: cleanTitle,
          fileSize: sizeStr,
          pages,
          scanning: false,
          content: contentBody,
        },
      });
      runSimulation(nodeId);
    }, 350);
  };

  const loadSampleIntoNode = (nodeId, sample) => {
    const target = state.meshNodes.find((n) => n.id === nodeId);
    if (!target) return;
    updateMeshNode(nodeId, {
      data: {
        ...target.data,
        fileName: sample.name,
        title: sample.title,
        fileSize: sample.size,
        pages: sample.pages,
        category: sample.category,
        scanning: true,
        extractedConcepts: sample.extractedConcepts
      }
    });
    setTimeout(() => {
      updateMeshNode(nodeId, {
        data: {
          ...target.data,
          fileName: sample.name,
          title: sample.title,
          fileSize: sample.size,
          pages: sample.pages,
          category: sample.category,
          scanning: false,
          extractedConcepts: sample.extractedConcepts
        }
      });
      runSimulation(nodeId);
    }, 850);
  };

  const handleCanvasMouseDown = (e) => {
    if (e.target.dataset.role === 'mesh-bg') {
      setIsPanning(true);
      panStart.current = { x: e.clientX - transform.x, y: e.clientY - transform.y };
    }
  };

  const handleCanvasMouseMove = (e) => {
    if (wiringFrom) {
      setWireCursor(screenToMesh(e.clientX, e.clientY));
      return;
    }
    if (draggingNodeId) {
      const pt = screenToMesh(e.clientX, e.clientY);
      updateMeshNode(draggingNodeId, {
        x: Math.round(pt.x - dragOffset.current.x),
        y: Math.round(pt.y - dragOffset.current.y)
      });
      return;
    }
    if (isPanning) {
      setTransform((prev) => ({
        ...prev,
        x: e.clientX - panStart.current.x,
        y: e.clientY - panStart.current.y
      }));
    }
  };

  const handleCanvasMouseUp = () => {
    setIsPanning(false);
    setDraggingNodeId(null);
    setWiringFrom(null);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.07 : 0.93;
    setTransform((prev) => ({
      ...prev,
      scale: Math.min(1.6, Math.max(0.45, prev.scale * factor))
    }));
  };

  const startWiring = (e, node) => {
    e.stopPropagation();
    const pos = getPortPos(node, 'right');
    setWiringFrom({ nodeId: node.id, x: pos.x, y: pos.y });
    setWireCursor(pos);
  };

  const completeWiring = (e, targetNode) => {
    e.stopPropagation();
    if (!wiringFrom || wiringFrom.nodeId === targetNode.id) {
      setWiringFrom(null);
      return;
    }
    const wireColor = targetNode.type === 'CONCEPT' ? '#F472B6' : '#38BDF8';
    addMeshWire(wiringFrom.nodeId, targetNode.id, wireColor);
    setWiringFrom(null);
  };

  const makeBezier = (x1, y1, x2, y2) => {
    const dx = Math.max(60, Math.abs(x2 - x1) * 0.52);
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-7.2rem)] min-h-[560px] gap-3">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt,.md"
        className="hidden"
        onChange={(e) => {
          if (uploadTargetNodeId && e.target.files?.[0]) {
            handleVirtualPdfFile(uploadTargetNodeId, e.target.files[0]);
          }
          e.target.value = '';
        }}
      />

      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => runSimulation()}
            disabled={simRunning}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black shadow-lg shadow-white/10 disabled:opacity-60 transition-all"
          >
            {simRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {simRunning ? 'Pulsing Pipeline...' : 'Run Simulation'}
          </button>

          <div className="flex rounded-lg border border-white/[0.08] bg-black p-0.5">
            <button
              onClick={() => setViewMode('3d')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${viewMode === '3d' ? 'bg-white/[0.12] text-[#F8FAFC]' : 'text-[#94A3B8]'}`}
            >
              3D Plane Mesh
            </button>
            <button
              onClick={() => setViewMode('2d')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${viewMode === '2d' ? 'bg-white/[0.12] text-[#F8FAFC]' : 'text-[#94A3B8]'}`}
            >
              2D Orbital Grid
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="hidden lg:inline text-[11px] text-[#94A3B8] mr-2">
            Drag <span className="text-[#F8FAFC]">Output ●</span> → <span className="text-[#38BDF8]">● Input</span> to wire • Click cable to unwire
          </span>
          <button onClick={() => setTransform((p) => ({ ...p, scale: Math.min(1.6, p.scale + 0.12) }))} className="p-1.5 rounded-lg bg-black border border-white/[0.08] text-[#94A3B8] hover:text-white hover:border-white/[0.2]" title="Zoom In">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setTransform((p) => ({ ...p, scale: Math.max(0.45, p.scale - 0.12) }))} className="p-1.5 rounded-lg bg-black border border-white/[0.08] text-[#94A3B8] hover:text-white hover:border-white/[0.2]" title="Zoom Out">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setTransform({ x: 25, y: 20, scale: 0.85 })} className="p-1.5 rounded-lg bg-black border border-white/[0.08] text-[#94A3B8] hover:text-white hover:border-white/[0.2]" title="Reset View">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              const nodes = state.meshNodes;
              const wires = state.meshWires;
              const inDegree = {};
              const adj = {};
              nodes.forEach((n) => {
                inDegree[n.id] = 0;
                adj[n.id] = [];
              });
              wires.forEach((w) => {
                const srcId = w.source || w.from;
                const tgtId = w.target || w.to;
                if (adj[srcId] && inDegree[tgtId] !== undefined) {
                  adj[srcId].push(tgtId);
                  inDegree[tgtId] += 1;
                }
              });

              const depth = {};
              const queue = nodes.filter((n) => inDegree[n.id] === 0).map((n) => n.id);
              queue.forEach((id) => { depth[id] = 0; });

              let head = 0;
              while (head < queue.length) {
                const curr = queue[head++];
                const nextDepth = (depth[curr] ?? 0) + 1;
                (adj[curr] || []).forEach((nxt) => {
                  if (depth[nxt] === undefined || nextDepth > depth[nxt]) {
                    depth[nxt] = nextDepth;
                    queue.push(nxt);
                  }
                });
              }

              const layers = {};
              nodes.forEach((n) => {
                const d = depth[n.id] ?? 0;
                if (!layers[d]) layers[d] = [];
                layers[d].push(n);
              });

              const positioned = [];
              Object.keys(layers)
                .map(Number)
                .sort((a, b) => a - b)
                .forEach((d) => {
                  layers[d].forEach((node, rowIdx) => {
                    positioned.push({
                      ...node,
                      x: 80 + d * 320,
                      y: 70 + rowIdx * 195,
                    });
                  });
                });

              positioned.forEach((n) => updateMeshNode(n.id, { x: n.x, y: n.y }));
              setTransform({ x: 25, y: 20, scale: 0.85 });
              addToast('Simulation endpoints arranged.');
            }}
            className="px-2.5 py-1.5 rounded-lg bg-black border border-white/[0.08] text-[#38BDF8] hover:text-white hover:border-white/[0.2] text-[11px] font-medium"
            title="Auto-arrange simulation endpoints"
          >
            Arrange
          </button>
          <button
            onClick={findBridges}
            disabled={loadingBridges}
            className="px-2.5 py-1.5 rounded-lg bg-black border border-white/[0.08] text-[#E4E4E7] hover:text-white hover:border-white/[0.2] text-[11px] font-medium disabled:opacity-50"
            title="Find unlinked cross-source knowledge bridges"
          >
            {loadingBridges ? 'Scanning...' : 'Find Bridges'}
          </button>
        </div>
      </div>

      {suggestedBridges.length > 0 && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#06060A]/90 border border-white/[0.1] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#38BDF8]">Suggested Bridges:</span>
            {suggestedBridges.slice(0, 4).map((b) => (
              <button
                key={`${b.sourceId}-${b.targetId}`}
                onClick={() => {
                  addMeshWire(b.sourceId, b.targetId, '#38BDF8');
                  setSuggestedBridges((prev) => prev.filter((x) => !(x.sourceId === b.sourceId && x.targetId === b.targetId)));
                }}
                className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.12] text-[11px] text-[#F8FAFC] transition-colors"
                title={`Shared: ${(b.sharedKeywords || []).join(', ')}`}
              >
                Wire {b.sourceLabel} ↔ {b.targetLabel}
              </button>
            ))}
          </div>
          <button
            onClick={() => setSuggestedBridges([])}
            className="text-[11px] text-[#94A3B8] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Deep-Space Black Plane Mesh Workspace + Right Inspector */}
      <div className="flex-1 flex gap-3 min-h-0 relative">
        <div
          ref={canvasWrapRef}
          data-role="mesh-bg"
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
          onWheel={handleWheel}
          className={`flex-1 rounded-2xl border border-white/[0.08] relative overflow-hidden select-none ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
          style={{
            background: 'radial-gradient(circle at 50% 45%, rgba(16, 18, 28, 0.55) 0%, rgba(0, 0, 0, 0.96) 100%)'
          }}
        >
          {/* NeonGlyphs 3D Backdrop */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <NeonGlyphs
              colors={["#a6f3fa", "#ea6fe0", "#6fd6f7", "#d351b6", "#5aaef0"]}
              cellSize={16}
              depth={12}
              tilt={25}
              turn={0}
              perspective={60}
              sway={0.5}
              density={0.1}
              speed={0.15}
              trails={0.25}
              glow={0.75}
              scramble={0.5}
              fade={0.75}
              aberration={0.5}
              mouseInteraction
              burstOnClick
              characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>?!"
              rotation={0}
              flicker={0.5}
              brightness={1}
              variation={0}
              opacity={1}
              intro
              lightMode={false}
            />
          </div>

          {/* Transformed World Layer */}
          <div
            data-role="mesh-bg"
            className="absolute inset-0 origin-top-left"
            style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` }}
          >
            {/* SVG Energy Cables Layer */}
            <svg className="overflow-visible absolute inset-0 pointer-events-none" width="1" height="1">
              <defs>
                <filter id="bgNeonGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {state.meshWires.map((wire) => {
                const src = state.meshNodes.find((n) => n.id === wire.source);
                const tgt = state.meshNodes.find((n) => n.id === wire.target);
                if (!src || !tgt) return null;
                const p1 = getPortPos(src, 'right');
                const p2 = getPortPos(tgt, 'left');
                const d = makeBezier(p1.x, p1.y, p2.x, p2.y);
                const isEnergized = activeWireIds.includes(wire.id);
                return (
                  <g key={wire.id} className="pointer-events-auto cursor-pointer group" onClick={() => deleteMeshWire(wire.id)}>
                    <path d={d} fill="none" stroke="transparent" strokeWidth="14" />
                    <path
                      d={d}
                      fill="none"
                      stroke={wire.color || '#E2E8F0'}
                      strokeWidth={isEnergized ? 3.2 : 1.8}
                      strokeOpacity={isEnergized ? 1 : 0.55}
                      filter={isEnergized ? 'url(#bgNeonGlow)' : undefined}
                    />
                    <circle r={isEnergized ? 5 : 2.6} fill={isEnergized ? '#FFFFFF' : wire.color || '#E2E8F0'} filter="url(#bgNeonGlow)">
                      <animateMotion dur={isEnergized ? '0.85s' : '3.2s'} repeatCount="indefinite" path={d} />
                    </circle>
                  </g>
                );
              })}

              {wiringFrom && (
                <path
                  d={makeBezier(wiringFrom.x, wiringFrom.y, wireCursor.x, wireCursor.y)}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  filter="url(#bgNeonGlow)"
                />
              )}
            </svg>

            {/* Draggable Virtual Nodes */}
            {state.meshNodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const isEnergized = activeNodeIds.includes(node.id);
              const isConcept = node.type === 'CONCEPT';
              const isSource = node.type.endsWith('_INPUT');
              const catMeta = getCategoryMeta(node.data?.category || 'General', state.subjects);
              const headerColor = isConcept ? catMeta.color : isSource ? '#F472B6' : '#38BDF8';

              return (
                <div
                  key={node.id}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                    const pt = screenToMesh(e.clientX, e.clientY);
                    dragOffset.current = { x: pt.x - node.x, y: pt.y - node.y };
                    setDraggingNodeId(node.id);
                  }}
                  style={{
                    left: node.x,
                    top: node.y,
                    width: NODE_WIDTH,
                    boxShadow: isEnergized
                      ? `0 0 28px ${headerColor}55, 0 0 0 1.5px ${headerColor}`
                      : isSelected
                      ? `0 0 20px rgba(248,250,252,0.16), 0 0 0 1.5px rgba(248,250,252,0.45)`
                      : '0 14px 34px rgba(0,0,0,0.85)'
                  }}
                  className="absolute rounded-xl bg-[#0B0B10]/90 backdrop-blur-xl border border-white/[0.08] transition-shadow cursor-move"
                >
                  {/* Input Socket Port (Left) */}
                  {!isSource && (
                    <div
                      onMouseUp={(e) => completeWiring(e, node)}
                      title="Drop wire here (Input Port)"
                      className="w-3.5 h-3.5 rounded-full bg-black border-2 border-[#38BDF8] hover:scale-125 transition-transform absolute -left-2 top-1/2 -translate-y-1/2 cursor-crosshair z-20"
                    />
                  )}

                  {/* Output Socket Port (Right) */}
                  <div
                    onMouseDown={(e) => startWiring(e, node)}
                    title="Drag from here to connect (Output Port)"
                    className="w-3.5 h-3.5 rounded-full bg-[#F8FAFC] border-2 border-black hover:scale-125 transition-transform absolute -right-2 top-1/2 -translate-y-1/2 cursor-crosshair z-20 shadow-md shadow-white/40"
                  />

                  {/* Node Header */}
                  <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2 rounded-t-xl bg-white/[0.03]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${isEnergized ? 'animate-ping' : ''}`}
                        style={{ backgroundColor: headerColor }}
                      />
                      <span className="text-[11px] font-semibold text-[#F8FAFC] truncate">{node.label}</span>
                    </div>
                    <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/80 text-[#94A3B8] border border-white/[0.06]">
                      {isConcept ? 'Star' : isSource ? 'Source' : 'Effect'}
                    </span>
                  </div>

                  {/* Node Body by Type */}
                  <div className="p-3 space-y-2 text-[11px]">
                    {node.type === 'PDF_INPUT' && (
                      <>
                        <div className="relative rounded-lg bg-black/90 border border-white/[0.08] p-2.5 flex items-center gap-2.5 overflow-hidden">
                          <div className="w-9 h-11 rounded bg-[#0B0B10] border border-white/[0.14] flex flex-col items-center justify-center shrink-0 relative">
                            <FileText className="w-4 h-4 text-[#F472B6]" />
                            <span className="text-[8px] text-[#E2E8F0] font-bold mt-0.5">PDF</span>
                            <div
                              className={`absolute left-0 right-0 h-[2px] bg-[#38BDF8] shadow-[0_0_8px_#38BDF8] ${
                                node.data?.scanning || isEnergized ? 'animate-bounce top-1/2' : 'top-2 opacity-40'
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium text-[#F8FAFC] truncate">{node.data?.fileName}</p>
                            <p className="text-[10px] text-[#94A3B8]">{node.data?.fileSize} • {node.data?.pages} pages</p>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() => {
                              setUploadTargetNodeId(node.id);
                              fileInputRef.current?.click();
                            }}
                            className="flex-1 py-1 rounded-md bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-[#F8FAFC] text-[10px] font-medium inline-flex items-center justify-center gap-1"
                          >
                            <FileUp className="w-3 h-3" /> Upload PDF
                          </button>
                        </div>
                      </>
                    )}

                    {node.type === 'URL_INPUT' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[#38BDF8]">
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate text-[10px]">{node.data?.url}</span>
                        </div>
                        <p className="text-[10px] text-[#94A3B8] truncate">{node.data?.title}</p>
                      </div>
                    )}

                    {node.type === 'NOTE_INPUT' && (
                      <div className="space-y-1">
                        <p className="font-medium text-[#F8FAFC] truncate">{node.data?.title}</p>
                        <p className="text-[10px] text-[#94A3B8] line-clamp-2">{node.data?.snippet}</p>
                      </div>
                    )}

                    {node.type === 'EFFECT_EXTRACT' && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] text-[#94A3B8]">
                          <span>Extraction Depth</span>
                          <span className="text-[#F8FAFC] font-semibold">Lvl {node.data?.depth || 3}</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="5"
                          value={node.data?.depth || 3}
                          onMouseDown={(e) => e.stopPropagation()}
                          onChange={(e) => updateMeshNode(node.id, { data: { ...node.data, depth: Number(e.target.value) } })}
                          className="w-full accent-[#38BDF8] h-1"
                        />
                        <p className="text-[10px] text-[#38BDF8] truncate">{node.data?.output}</p>
                      </div>
                    )}

                    {node.type === 'EFFECT_SUMMARIZE' && (
                      <div className="space-y-1.5">
                        <div className="flex gap-1">
                          {['Concise', 'Technical', 'Bullet'].map((m) => (
                            <button
                              key={m}
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={() => updateMeshNode(node.id, { data: { ...node.data, mode: m } })}
                              className={`flex-1 py-0.5 rounded text-[9px] border ${
                                node.data?.mode === m ? 'bg-white/[0.12] border-white/[0.3] text-white' : 'bg-black border-white/[0.08] text-[#94A3B8]'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                        <p className="text-[10px] text-[#A78BFA] truncate">{node.data?.output}</p>
                      </div>
                    )}

                    {node.type === 'EFFECT_LINK' && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] text-[#94A3B8]">
                          <span>Resonance Threshold</span>
                          <span className="text-[#F472B6] font-semibold">{Math.round((node.data?.threshold || 0.75) * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="50"
                          max="95"
                          value={Math.round((node.data?.threshold || 0.75) * 100)}
                          onMouseDown={(e) => e.stopPropagation()}
                          onChange={(e) => updateMeshNode(node.id, { data: { ...node.data, threshold: Number(e.target.value) / 100 } })}
                          className="w-full accent-[#F472B6] h-1"
                        />
                        <p className="text-[10px] text-[#94A3B8] truncate">{node.data?.output}</p>
                      </div>
                    )}

                    {node.type === 'EFFECT_VECTOR' && (
                      <div className="space-y-1.5">
                        <div className="flex items-end gap-1 h-7 px-1 bg-black rounded border border-white/[0.08] py-1">
                          {[40, 80, 55, 95, 65, 85, 45, 75, 60, 90, 50, 70].map((v, i) => (
                            <div
                              key={i}
                              className={`flex-1 rounded-full ${isEnergized ? 'animate-pulse' : ''}`}
                              style={{ height: `${v}%`, backgroundColor: i % 2 === 0 ? '#38BDF8' : '#E2E8F0' }}
                            />
                          ))}
                        </div>
                        <p className="text-[10px] text-[#38BDF8] truncate">{node.data?.output}</p>
                      </div>
                    )}

                    {isConcept && (
                      <div className="flex items-center justify-between">
                        <CategoryBadge category={node.data?.category || 'Artificial Intelligence'} />
                        <Orbit className="w-3.5 h-3.5 text-[#E2E8F0]" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating Bottom Spawner Toolbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#06060A]/95 backdrop-blur-xl border border-white/[0.1] shadow-2xl z-30 max-w-[95%] overflow-x-auto">
            <span className="text-[10px] uppercase tracking-wider text-[#71717A] px-1.5 shrink-0">Spawn:</span>
            {[
              { type: 'PDF_INPUT', label: 'PDF Scanner', icon: ScanLine, color: '#F472B6' },
              { type: 'URL_INPUT', label: 'URL Portal', icon: Globe, color: '#38BDF8' },
              { type: 'EFFECT_EXTRACT', label: 'Extractor', icon: Cpu, color: '#E2E8F0' },
              { type: 'EFFECT_SUMMARIZE', label: 'Summarizer', icon: Wand2, color: '#A78BFA' },
              { type: 'EFFECT_LINK', label: 'Linker', icon: Link2, color: '#F472B6' },
              { type: 'EFFECT_VECTOR', label: 'Embedder', icon: Activity, color: '#38BDF8' },
              { type: 'CONCEPT', label: 'Concept Star', icon: Orbit, color: '#F59E0B' },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.type}
                  onClick={() => spawnNode(btn.type)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] hover:border-white/[0.2] text-[11px] font-medium text-[#F8FAFC] whitespace-nowrap transition-colors"
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: btn.color }} />
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right-Side Node & Simulation Inspector */}
        <div className="hidden xl:flex w-80 shrink-0 flex-col rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] p-4 overflow-y-auto gap-4">
          {selectedNode ? (
            <>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/[0.08]">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#38BDF8] font-semibold">{selectedNode.type.replace('_', ' ')}</span>
                  <h3 className="text-sm font-semibold text-[#F8FAFC] mt-0.5">{selectedNode.label}</h3>
                </div>
                <button
                  onClick={() => {
                    deleteMeshNode(selectedNode.id);
                    setSelectedNodeId(null);
                  }}
                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15"
                  title="Delete Node"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {selectedNode.type === 'PDF_INPUT' && (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-[#94A3B8]">Load a real PDF, Markdown, or text file from your device:</p>
                  <button
                    onClick={() => {
                      setUploadTargetNodeId(selectedNode.id);
                      fileInputRef.current?.click();
                    }}
                    className="w-full py-2 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black inline-flex items-center justify-center gap-1.5"
                  >
                    <FileUp className="w-3.5 h-3.5" /> Upload Local PDF / Text
                  </button>
                </div>
              )}

              {selectedNode.type === 'URL_INPUT' && (
                <div className="space-y-2.5">
                  <label className="block text-[10px] uppercase tracking-wider text-[#94A3B8]">Target URL</label>
                  <input
                    type="url"
                    value={selectedNode.data?.url || ''}
                    onChange={(e) =>
                      updateMeshNode(selectedNode.id, {
                        data: { ...selectedNode.data, url: e.target.value, content: '' },
                      })
                    }
                    placeholder="https://..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/[0.1] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                  <button
                    onClick={() => fetchUrlIntoNode(selectedNode)}
                    disabled={fetchingUrl}
                    className="w-full py-2 rounded-lg text-xs font-semibold bg-[#38BDF8] hover:bg-[#7DD3FC] text-black inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {fetchingUrl ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                    {fetchingUrl ? 'Harvesting...' : 'Fetch & Harvest URL'}
                  </button>
                </div>
              )}

              {selectedNode.type === 'NOTE_INPUT' && (
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase tracking-wider text-[#94A3B8]">Note Title</label>
                  <input
                    type="text"
                    value={selectedNode.data?.title || ''}
                    onChange={(e) =>
                      updateMeshNode(selectedNode.id, {
                        data: { ...selectedNode.data, title: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/[0.1] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                  <label className="block text-[10px] uppercase tracking-wider text-[#94A3B8]">Thought Content</label>
                  <textarea
                    rows={3}
                    value={selectedNode.data?.snippet || ''}
                    onChange={(e) =>
                      updateMeshNode(selectedNode.id, {
                        data: { ...selectedNode.data, snippet: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/[0.1] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              )}

              {selectedNode.type === 'CONCEPT' && (
                <div className="space-y-3">
                  <CategoryBadge category={selectedNode.data?.category || 'Artificial Intelligence'} />
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{selectedNode.data?.description}</p>
                  <button
                    onClick={() => onAskConcept(`Explain how ${selectedNode.label} connects to my other notes.`)}
                    className="w-full py-2 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Ask MindGraph
                  </button>
                </div>
              )}

              {!selectedNode.type.endsWith('_INPUT') && selectedNode.type !== 'CONCEPT' && (
                <div className="p-3 rounded-xl bg-black/80 border border-white/[0.08] space-y-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#38BDF8]">Live Effect Output</p>
                  <p className="text-xs text-[#F8FAFC]">{selectedNode.data?.output || 'Ready for pulse'}</p>
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-[#94A3B8]">Click any node on the Galaxy Mesh to inspect or configure it.</p>
          )}

          {/* Simulation Telemetry Log */}
          <div className="mt-auto pt-3 border-t border-white/[0.08] space-y-2">
            <p className="text-[10px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-[#38BDF8]" /> Simulation Telemetry
            </p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {simLogs.map((l, idx) => (
                <p key={idx} className="text-[11px] text-[#CBD5E1] bg-black/75 px-2.5 py-1.5 rounded-lg border border-white/[0.06] leading-snug">
                  {l}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 9. PAGE 1 — OVERVIEW (BLACK GALAXY DASHBOARD)
// ============================================================================

const DashboardPage = ({ onNavigate, onLaunchPdfScanner, onSelectItem, onOpenCapture }) => {
  const { state, acceptDiscovery } = useWorkspace();
  const firstName = (state.settings.profile.name || 'Akriti').split(' ')[0];
  const pendingDiscoveries = state.discoveries.filter((d) => d.status === 'pending').slice(0, 3);
  const recentItems = [...state.knowledgeItems].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Greeting + 3 Matte-Black Glass Quick-Action Cards */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F8FAFC] tracking-tight">Good morning, {firstName}.</h1>
          <p className="text-xs text-[#94A3B8] mt-1">Your Black Galaxy constellation is active. Wire sources, run simulations, and discover links.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            onClick={() => onNavigate('graph')}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#0B0B10]/90 hover:bg-[#12121A] backdrop-blur-xl border border-white/[0.08] hover:border-white/[0.2] transition-all text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#F8FAFC] shrink-0">
              <Orbit className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#F8FAFC]">Launch Galaxy Mesh</p>
              <p className="text-[10px] text-[#94A3B8]">Interactive 3D node plane</p>
            </div>
          </button>

          <button
            onClick={onLaunchPdfScanner}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#0B0B10]/90 hover:bg-[#12121A] backdrop-blur-xl border border-white/[0.08] hover:border-white/[0.2] transition-all text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-[#F472B6]/10 border border-[#F472B6]/30 flex items-center justify-center text-[#F472B6] shrink-0">
              <ScanLine className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#F8FAFC]">Virtual PDF Scanner</p>
              <p className="text-[10px] text-[#94A3B8]">Spawn & scan on mesh</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('ask')}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#0B0B10]/90 hover:bg-[#12121A] backdrop-blur-xl border border-white/[0.08] hover:border-white/[0.2] transition-all text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-[#38BDF8]/10 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#F8FAFC]">Ask MindGraph</p>
              <p className="text-[10px] text-[#94A3B8]">Query your constellation</p>
            </div>
          </button>
        </div>
      </div>

      {/* 3 High-Craft Analytics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Knowledge Distribution</h2>
            <button
              onClick={() => onNavigate('subjects')}
              className="text-[10px] px-2.5 py-1 rounded-lg bg-[#F4F4F5] text-[#050507] font-semibold hover:bg-white transition-colors"
            >
              + Add Subject
            </button>
          </div>
          <KnowledgeDonutChart
            items={state.knowledgeItems}
            subjects={state.subjects}
            onAddKnowledge={() => onOpenCapture('note')}
            onAddSubject={() => onNavigate('subjects')}
          />
        </div>

        <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08]">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Neural Resonance</h2>
            <Activity className="w-4 h-4 text-[#E2E8F0]" />
          </div>
          <NeuralResonanceWaveform nodeCount={state.meshNodes.length} wireCount={state.meshWires.length} />
        </div>

        <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08]">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Ingestion Velocity</h2>
            <span className="text-[11px] text-[#94A3B8]">Last Week</span>
          </div>
          <IngestionVelocityChart />
        </div>
      </div>

      {/* Bottom 2-Column Layout: Recent Activity + Cosmic Signal Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Recent Knowledge & Pipelines</h2>
              <p className="text-[11px] text-[#94A3B8]">Click any item to open in My Knowledge preview</p>
            </div>
            <button onClick={() => onNavigate('knowledge')} className="text-xs text-[#38BDF8] hover:underline inline-flex items-center gap-1">
              Library <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentItems.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  onSelectItem(item);
                  onNavigate('knowledge');
                }}
                className="p-3.5 rounded-xl bg-[#0B0B10]/90 hover:bg-white/[0.05] border border-white/[0.08] hover:border-white/[0.2] cursor-pointer transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <SourceBadge type={item.sourceType} />
                  <span className="text-[10px] text-[#71717A]">{formatDate(item.createdAt)}</span>
                </div>
                <p className="text-xs font-semibold text-[#F8FAFC] truncate">{item.title}</p>
                <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Cosmic Signal Inbox</h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#F8FAFC] text-black font-semibold">{pendingDiscoveries.length}</span>
            </div>
            <button onClick={() => onNavigate('discover')} className="text-[11px] text-[#38BDF8] hover:underline">View all</button>
          </div>

          <div className="space-y-2.5 flex-1">
            {pendingDiscoveries.length === 0 ? (
              <p className="text-xs text-[#94A3B8] text-center py-8">All cosmic signals reviewed.</p>
            ) : (
              pendingDiscoveries.map((d) => (
                <div key={d.id} className="p-3 rounded-xl bg-[#0B0B10]/90 border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/[0.06] text-[#F472B6]">{d.type}</span>
                    <button
                      onClick={() => acceptDiscovery(d.id)}
                      className="text-[11px] font-medium text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" /> Wire
                    </button>
                  </div>
                  <p className="text-xs font-medium text-[#F8FAFC]">{d.title}</p>
                  <p className="text-[11px] text-[#94A3B8] line-clamp-2">{d.explanation}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 10. PAGE 2 — MY KNOWLEDGE (SPLIT-PANE DOCUMENTS LIBRARY & LIVE PREVIEW)
// ============================================================================

const MyKnowledgePage = ({ selectedItem, onSelectItem, onOpenModal, onEditItem, onDeleteItem, onSpawnOnMesh }) => {
  const { state } = useWorkspace();
  const [query, setQuery] = useState('');
  const [sourceTab, setSourceTab] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('table');

  const filtered = useMemo(() => {
    let list = [...state.knowledgeItems];
    if (sourceTab !== 'All') list = list.filter((i) => i.sourceType === sourceTab);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.summary.toLowerCase().includes(q) ||
          i.tags.some((t) => t.includes(q))
      );
    }
    list.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return list;
  }, [state.knowledgeItems, sourceTab, query, sortBy]);

  const activeDoc = selectedItem || filtered[0] || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#F8FAFC]">Documents & Knowledge Library</h1>
          <p className="text-xs text-[#94A3B8]">Select any item for live page preview or spawn it directly onto the Galaxy Mesh</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => onOpenModal('note')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black">
            <Plus className="w-3.5 h-3.5" /> New Note
          </button>
          <button onClick={() => onOpenModal('upload')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0B0B10] hover:bg-white/[0.08] text-[#F8FAFC] border border-white/[0.1]">
            <FileUp className="w-3.5 h-3.5 text-[#F472B6]" /> Upload PDF
          </button>
          <button onClick={() => onOpenModal('url')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0B0B10] hover:bg-white/[0.08] text-[#F8FAFC] border border-white/[0.1]">
            <Globe className="w-3.5 h-3.5 text-[#38BDF8]" /> Add URL
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 xl:col-span-8 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 bg-black p-1 rounded-lg border border-white/[0.08]">
              {['All', 'PDF', 'Note', 'URL'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSourceTab(tab)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    sourceTab === tab ? 'bg-white/[0.12] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-1 sm:flex-initial">
              <div className="relative flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search documents..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC] focus:outline-none focus:border-white/[0.25]"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="title">A–Z</option>
              </select>
              <div className="flex rounded-lg border border-white/[0.08] bg-black p-0.5">
                <button onClick={() => setViewMode('table')} className={`p-1 rounded ${viewMode === 'table' ? 'bg-white/[0.12] text-white' : 'text-[#94A3B8]'}`}><List className="w-3.5 h-3.5" /></button>
                <button onClick={() => setViewMode('grid')} className={`p-1 rounded ${viewMode === 'grid' ? 'bg-white/[0.12] text-white' : 'text-[#94A3B8]'}`}><Grid className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>

          {viewMode === 'table' ? (
            <div className="divide-y divide-white/[0.06]">
              <div className="grid grid-cols-12 text-[10px] uppercase tracking-wider text-[#71717A] pb-2 px-2">
                <span className="col-span-6">Name</span>
                <span className="col-span-3">Category</span>
                <span className="col-span-3 text-right">Date</span>
              </div>
              {filtered.map((item) => {
                const isSelected = activeDoc?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectItem(item)}
                    className={`grid grid-cols-12 items-center py-3 px-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected ? 'bg-white/[0.08] border border-white/[0.15]' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="col-span-6 pr-2 min-w-0">
                      <p className="text-xs font-medium text-[#F8FAFC] truncate">{item.title}</p>
                      <p className="text-[10px] text-[#94A3B8] mt-0.5">{item.fileSize || 'Note'} • {item.sourceType}</p>
                    </div>
                    <div className="col-span-3">
                      <CategoryBadge category={item.category} />
                    </div>
                    <div className="col-span-3 text-right text-[11px] text-[#94A3B8]">
                      {formatDate(item.createdAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectItem(item)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-colors space-y-2 ${
                    activeDoc?.id === item.id ? 'bg-white/[0.08] border-white/[0.25]' : 'bg-[#0B0B10] border-white/[0.08] hover:border-white/[0.2]'
                  }`}
                >
                  <div className="flex justify-between">
                    <SourceBadge type={item.sourceType} />
                    <span className="text-[10px] text-[#71717A]">{formatDate(item.createdAt)}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#F8FAFC] truncate">{item.title}</p>
                  <CategoryBadge category={item.category} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Pane: Live Document Preview Panel */}
        <div className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-[#06060A]/90 backdrop-blur-xl border border-white/[0.08] p-4 space-y-4">
          {activeDoc ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#F8FAFC] leading-snug">{activeDoc.title}</h2>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">{activeDoc.fileSize || 'Document'} • {activeDoc.sourceType}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => onEditItem(activeDoc)} className="p-1.5 rounded-lg bg-white/[0.05] text-[#94A3B8] hover:text-white" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onDeleteItem(activeDoc)} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>

              <div className="space-y-2 text-xs py-2.5 border-y border-white/[0.08]">
                <div className="flex justify-between"><span className="text-[#94A3B8]">Created by</span><span className="text-[#F8FAFC]">{activeDoc.author || 'Akriti Sharma'}</span></div>
                <div className="flex justify-between items-center"><span className="text-[#94A3B8]">Domain</span><CategoryBadge category={activeDoc.category} /></div>
                <div className="flex justify-between"><span className="text-[#94A3B8]">Uploaded</span><span className="text-[#F8FAFC]">{formatDate(activeDoc.createdAt)}</span></div>
              </div>

              <button
                onClick={() => onSpawnOnMesh(activeDoc)}
                className="w-full py-2 rounded-xl text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black inline-flex items-center justify-center gap-1.5 shadow-lg shadow-white/10"
              >
                <Orbit className="w-3.5 h-3.5" /> Spawn on Galaxy Mesh
              </button>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#94A3B8]">Document Preview</p>
                <div className="rounded-xl bg-[#F8FAFC] text-[#09090B] p-4 shadow-inner max-h-72 overflow-y-auto space-y-2.5 border border-white/[0.12]">
                  <div className="border-b border-slate-200 pb-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-600 font-bold">{activeDoc.category}</p>
                    <h3 className="text-xs font-bold text-slate-950 mt-0.5">{activeDoc.title}</h3>
                    <p className="text-[9px] text-slate-500 mt-0.5">Author: {activeDoc.author || 'Akriti Sharma'} • {formatDate(activeDoc.createdAt)}</p>
                  </div>
                  <p className="text-[10px] text-slate-700 font-medium bg-slate-100 p-2 rounded border-l-2 border-slate-900">
                    {activeDoc.summary}
                  </p>
                  <div className="text-[10px] text-slate-700 whitespace-pre-line leading-relaxed">
                    {activeDoc.content}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#94A3B8] text-center py-10">Select a document to preview.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 11. PAGE 4 — ASK MINDGRAPH
// ============================================================================

const AskMindGraphPage = ({ prefillPrompt, onClearPrefill, onOpenDoc }) => {
  const { state, createConversation, deleteConversation, appendMessages, addToast } = useWorkspace();
  const [activeConvId, setActiveConvId] = useState(state.conversations[0]?.id || null);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  const activeConv = state.conversations.find((c) => c.id === activeConvId) || null;

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onClearPrefill?.();
    }
  }, [prefillPrompt, onClearPrefill]);

  const sendPrompt = async (text) => {
    const clean = text.trim();
    if (!clean || thinking) return;
    let cid = activeConvId;
    if (!cid) {
      cid = createConversation(clean.slice(0, 34));
      setActiveConvId(cid);
    }
    appendMessages(cid, [{ id: `m-${Date.now()}`, role: 'user', content: clean, timestamp: new Date().toISOString() }]);
    setInput('');
    setThinking(true);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess?.session?.access_token;
      const resp = await fetch('/api/graph/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: clean,
          items: state.knowledgeItems,
          nodes: state.meshNodes,
          wires: state.meshWires,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        appendMessages(cid, [{
          id: `m-${Date.now() + 1}`,
          role: 'assistant',
          content: data.answer,
          sources: data.sources || [],
          timestamp: new Date().toISOString(),
        }]);
        setThinking(false);
        return;
      }
    } catch {
      // Fallback to local RAG if backend is unreachable
    }

    const res = mindGraphService.queryLocalRag(clean, state.knowledgeItems, state.meshNodes);
    appendMessages(cid, [{ id: `m-${Date.now() + 1}`, role: 'assistant', content: res.content, sources: res.sources, timestamp: new Date().toISOString() }]);
    setThinking(false);
  };

  return (
    <div className="flex h-[calc(100vh-7.5rem)] min-h-[520px] gap-3">
      <div className="hidden md:flex w-60 shrink-0 flex-col rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] p-3">
        <button
          onClick={() => setActiveConvId(createConversation('New Cosmic Thread'))}
          className="w-full py-2 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black inline-flex items-center justify-center gap-1.5 mb-3"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" /> New Conversation
        </button>
        <div className="flex-1 overflow-y-auto space-y-1">
          {state.conversations.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveConvId(c.id)}
              className={`group flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer text-xs ${
                c.id === activeConvId ? 'bg-white/[0.1] text-[#F8FAFC]' : 'text-[#94A3B8] hover:bg-white/[0.04]'
              }`}
            >
              <span className="truncate">{c.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteConversation(c.id);
                }}
                className="opacity-0 group-hover:opacity-100 hover:text-red-400"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] min-w-0">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="max-w-lg mx-auto py-8 space-y-5">
              <div className="text-center space-y-1.5">
                <Sparkles className="w-7 h-7 text-[#38BDF8] mx-auto" />
                <h2 className="text-base font-semibold text-[#F8FAFC]">Ask MindGraph</h2>
                <p className="text-xs text-[#94A3B8]">Synthesize answers directly from your Black Galaxy knowledge base.</p>
              </div>
              <div className="space-y-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendPrompt(q)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-black hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/[0.2] text-xs text-[#F8FAFC] flex justify-between items-center"
                  >
                    <span>{q}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#38BDF8]" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-2xl rounded-xl px-4 py-3 text-xs leading-relaxed ${msg.role === 'user' ? 'bg-[#F8FAFC] text-black font-medium' : 'bg-[#0B0B10] border border-white/[0.08] text-[#F8FAFC]'}`}>
                  <div className="whitespace-pre-line">{msg.content}</div>
                  {msg.role === 'assistant' && (
                    <div className="mt-2.5 pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {(msg.sources || []).map((sid) => {
                          const doc = state.knowledgeItems.find((i) => i.id === sid);
                          if (!doc) return null;
                          return (
                            <button key={sid} onClick={() => onOpenDoc(doc)} className="px-2 py-0.5 rounded bg-white/[0.06] hover:bg-white/[0.12] text-[10px] text-[#38BDF8] border border-white/[0.08]">
                              {doc.title}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(msg.content);
                          addToast('Copied answer to clipboard.');
                        }}
                        className="text-[10px] text-[#94A3B8] hover:text-white inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {thinking && <p className="text-xs text-[#38BDF8] animate-pulse">Scanning constellation...</p>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="p-3 border-t border-white/[0.08] flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your notes, PDFs, or Galaxy Mesh..."
            className="flex-1 px-3.5 py-2 rounded-xl text-xs bg-black border border-white/[0.08] text-[#F8FAFC] focus:outline-none focus:border-white/[0.25]"
          />
          <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black inline-flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 12. PAGE 5 — SMART SEARCH
// ============================================================================

const SmartSearchPage = ({ initialQuery, onClearInitial, onOpenDoc }) => {
  const { state, addSearchHistory, clearSearchHistory } = useWorkspace();
  const [query, setQuery] = useState(initialQuery || '');
  const [mode, setMode] = useState('semantic');
  const [cat, setCat] = useState('All');

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      addSearchHistory(initialQuery);
      onClearInitial?.();
    }
  }, [initialQuery]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tokens = q.split(/\W+/).filter((t) => t.length > 1);
    return state.knowledgeItems
      .filter((i) => (cat === 'All' ? true : i.category === cat))
      .map((item) => {
        if (!q) return { item, score: 100 };
        const hay = `${item.title} ${item.summary} ${item.content} ${item.tags.join(' ')}`.toLowerCase();
        if (mode === 'keyword') return { item, score: hay.includes(q) ? 96 : 0 };
        let s = 0;
        tokens.forEach((t) => {
          if (item.title.toLowerCase().includes(t)) s += 38;
          if (item.summary.toLowerCase().includes(t)) s += 26;
          if (item.content.toLowerCase().includes(t)) s += 18;
        });
        return { item, score: Math.min(99, s) };
      })
      .filter((r) => (q ? r.score > 0 : true))
      .sort((a, b) => b.score - a.score);
  }, [state.knowledgeItems, query, mode, cat]);

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && query.trim() && addSearchHistory(query.trim())}
              placeholder="Search across notes, PDFs, and concepts..."
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-black border border-white/[0.08] text-[#F8FAFC] focus:outline-none focus:border-white/[0.25]"
            />
          </div>
          <div className="flex rounded-xl border border-white/[0.08] bg-black p-0.5">
            <button onClick={() => setMode('keyword')} className={`px-3 py-1.5 rounded-lg text-xs ${mode === 'keyword' ? 'bg-white/[0.12] text-white' : 'text-[#94A3B8]'}`}>Keyword</button>
            <button onClick={() => setMode('semantic')} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${mode === 'semantic' ? 'bg-[#F8FAFC] text-black' : 'text-[#94A3B8]'}`}>Semantic</button>
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="px-3 py-2 rounded-xl text-xs bg-black border border-white/[0.08] text-[#F8FAFC]">
            <option value="All">All Subjects</option>
            {Array.from(new Set([...(state.subjects || []).map((s) => s.name), ...state.knowledgeItems.map((i) => i.category).filter(Boolean)])).map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>

        {state.searchHistory.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
            <History className="w-3.5 h-3.5 text-[#71717A]" />
            {state.searchHistory.slice(0, 5).map((h) => (
              <button key={h} onClick={() => setQuery(h)} className="px-2 py-0.5 rounded bg-black border border-white/[0.08] text-[#94A3B8] hover:text-white">{h}</button>
            ))}
            <button onClick={clearSearchHistory} className="text-[10px] text-[#71717A] hover:text-red-400 ml-1">Clear</button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {results.map(({ item, score }) => (
          <div
            key={item.id}
            onClick={() => onOpenDoc(item)}
            className="p-4 rounded-2xl bg-[#0B0B10]/90 backdrop-blur-xl border border-white/[0.08] hover:border-white/[0.2] cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><SourceBadge type={item.sourceType} /><CategoryBadge category={item.category} /></div>
              {query.trim() && <span className="text-[11px] font-medium text-[#38BDF8]">{score}% match</span>}
            </div>
            <h3 className="text-sm font-semibold text-[#F8FAFC]">{item.title}</h3>
            <p className="text-xs text-[#94A3B8] line-clamp-2">{item.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 13. PAGE 6 — DISCOVER
// ============================================================================

const DiscoverPage = () => {
  const { state, acceptDiscovery, dismissDiscovery } = useWorkspace();
  const [tab, setTab] = useState('All');
  const pending = state.discoveries.filter((d) => d.status === 'pending');
  const list = tab === 'All' ? pending : pending.filter((d) => d.type === tab);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {['All', 'Suggested Connections', 'Knowledge Gaps', 'Similar Concepts', 'Forgotten Notes'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${tab === t ? 'bg-[#F8FAFC] border-white text-black' : 'bg-[#06060A] border-white/[0.08] text-[#94A3B8] hover:text-white'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {list.map((d) => (
          <div key={d.id} className="p-4 rounded-2xl bg-[#0B0B10]/90 backdrop-blur-xl border border-white/[0.08] flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/[0.06] text-[#F472B6]">{d.type}</span>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">{d.title}</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{d.explanation}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
              <div className="flex flex-wrap gap-1.5">
                {d.concepts.map((c) => (
                  <span key={c} className="text-[10px] px-2 py-0.5 rounded bg-white/[0.05] text-[#CBD5E1] border border-white/[0.08]">{c}</span>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => dismissDiscovery(d.id)} className="px-2.5 py-1 rounded-lg text-xs bg-white/[0.05] hover:bg-white/[0.1] text-[#94A3B8]">Dismiss</button>
                <button onClick={() => acceptDiscovery(d.id)} className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {d.sourceNodeId ? 'Accept & Wire' : 'Accept'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 14. PAGE 7 — COLLECTIONS
// ============================================================================

const CollectionsPage = ({ onOpenDoc }) => {
  const { state, createCollection, deleteCollection, addItemToCollection, removeItemFromCollection } = useWorkspace();
  const [activeId, setActiveId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const activeCol = state.collections.find((c) => c.id === activeId) || null;

  if (activeCol) {
    const items = activeCol.itemIds.map((id) => state.knowledgeItems.find((i) => i.id === id)).filter(Boolean);
    const available = state.knowledgeItems.filter((i) => !activeCol.itemIds.includes(i.id));
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button onClick={() => setActiveId(null)} className="p-1.5 rounded-lg bg-[#0B0B10] border border-white/[0.08] text-[#94A3B8] hover:text-white"><ChevronLeft className="w-4 h-4" /></button>
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">{activeCol.name}</h2>
              <p className="text-xs text-[#94A3B8]">{activeCol.description}</p>
            </div>
          </div>
          <button onClick={() => { deleteCollection(activeCol.id); setActiveId(null); }} className="px-3 py-1.5 rounded-lg text-xs text-red-400 bg-red-500/10 border border-red-500/25">Delete Collection</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {items.map((item) => (
            <div key={item.id} onClick={() => onOpenDoc(item)} className="p-4 rounded-xl bg-[#0B0B10]/90 border border-white/[0.08] hover:border-white/[0.2] cursor-pointer space-y-2">
              <div className="flex justify-between">
                <CategoryBadge category={item.category} />
                <button onClick={(e) => { e.stopPropagation(); removeItemFromCollection(activeCol.id, item.id); }} className="text-[11px] text-[#94A3B8] hover:text-red-400">Remove</button>
              </div>
              <p className="text-sm font-semibold text-[#F8FAFC]">{item.title}</p>
              <p className="text-xs text-[#94A3B8] line-clamp-2">{item.summary}</p>
            </div>
          ))}
        </div>

        {available.length > 0 && (
          <div className="p-4 rounded-xl bg-[#06060A]/85 border border-white/[0.08] space-y-2">
            <p className="text-xs font-medium text-[#94A3B8]">Add Items to Constellation</p>
            <div className="flex flex-wrap gap-2">
              {available.map((it) => (
                <button key={it.id} onClick={() => addItemToCollection(activeCol.id, it.id)} className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-xs text-[#F8FAFC]">
                  + {it.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-lg font-semibold text-[#F8FAFC]">Collections</h1>
          <p className="text-xs text-[#94A3B8]">Thematic constellations grouping your notes and papers</p>
        </div>
        <button onClick={() => setShowNew(true)} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black inline-flex items-center gap-1.5">
          <FolderPlus className="w-3.5 h-3.5" /> New Collection
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.collections.map((col) => (
          <div key={col.id} onClick={() => setActiveId(col.id)} className="p-5 rounded-2xl bg-[#0B0B10]/90 backdrop-blur-xl border border-white/[0.08] hover:border-white/[0.2] cursor-pointer space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: col.color }} />
              <span className="text-[11px] text-[#94A3B8]">{col.itemIds.length} items</span>
            </div>
            <h3 className="text-sm font-semibold text-[#F8FAFC]">{col.name}</h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">{col.description}</p>
          </div>
        ))}
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              createCollection({ name: name.trim(), description: desc.trim() || 'Curated constellation.', color: '#38BDF8' });
              setName('');
              setDesc('');
              setShowNew(false);
            }}
            className="w-full max-w-md rounded-2xl bg-[#0B0B10] border border-white/[0.1] p-5 space-y-3.5"
          >
            <h3 className="text-sm font-semibold text-[#F8FAFC]">New Collection</h3>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Collection name" className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" />
            <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description" className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNew(false)} className="px-3 py-1.5 rounded-lg text-xs bg-white/[0.05] text-[#94A3B8]">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-black">Create</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 15. PAGE 8 — SETTINGS (BLACK GALAXY THEME & BACKGROUND ENGINE)
// ============================================================================

const SettingsPage = () => {
  const { state, updateSettings, resetWorkspace, addToast, addKnowledgeItem, addSubject } = useWorkspace();
  const [profile, setProfile] = useState(state.settings.profile);
  const [confirmReset, setConfirmReset] = useState(false);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindgraph-black-galaxy-export.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Workspace exported as JSON.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-5xl">
      {/* Profile */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateSettings({ profile });
          addToast('Profile updated.');
        }}
        className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3.5"
      >
        <h2 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2"><User className="w-4 h-4 text-[#E2E8F0]" /> Profile Settings</h2>
        <input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" placeholder="Full Name" />
        <input type="text" value={profile.role} onChange={(e) => setProfile({ ...profile, role: e.target.value })} className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" placeholder="Role" />
        <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" placeholder="Email" />
        <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black">Save Profile</button>
      </form>

      {/* Black Galaxy Theme & Data */}
      <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-5">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2"><Palette className="w-4 h-4 text-[#38BDF8]" /> Black Galaxy Theme & Engine</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ACCENT_PRESETS).map(([k, p]) => (
              <button
                key={k}
                onClick={() => updateSettings({ appearance: { ...state.settings.appearance, accent: k } })}
                className={`px-3 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 transition-colors ${
                  state.settings.appearance.accent === k ? 'bg-white/[0.12] border-white/[0.35] text-white' : 'bg-black border-white/[0.08] text-[#94A3B8]'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.primary }} />
                {p.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <span className="text-xs text-[#94A3B8]">Background Engine</span>
            <div className="flex gap-1 bg-black p-0.5 rounded-lg border border-white/[0.08]">
              {[
                { id: 'deep-galaxy', label: 'Deep Galaxy' },
                { id: 'event-horizon', label: 'Event Horizon' },
                { id: 'pure-void', label: 'Pure Void' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => updateSettings({ appearance: { ...state.settings.appearance, bgMode: m.id } })}
                  className={`px-2.5 py-1 rounded text-[11px] transition-colors ${
                    (state.settings.appearance.bgMode || 'deep-galaxy') === m.id ? 'bg-white/[0.14] text-[#F8FAFC]' : 'text-[#94A3B8]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex flex-wrap gap-2">
          <button onClick={exportJson} className="px-3.5 py-2 rounded-lg text-xs bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-[#F8FAFC] inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-[#38BDF8]" /> Export JSON
          </button>
          <button onClick={() => setConfirmReset(true)} className="px-3.5 py-2 rounded-lg text-xs bg-red-500/10 border border-red-500/25 text-red-400 inline-flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      </div>

      <GoogleDriveSection
        subjects={state.subjects || []}
        onToast={addToast}
        onImportToKnowledge={async (df) => {
          const subj = df.subject_id || 'General';
          if (!(state.subjects || []).some((s) => s.name.toLowerCase() === subj.toLowerCase())) {
            addSubject({ name: subj, description: '', color: hashColorFor(subj), icon: '📁', subcategories: [] });
          }
          const summary = df.extracted_text ? df.extracted_text.slice(0, 140) : `Google Drive file (${df.processing_status})`;
          const content = df.extracted_text || `Stored in Google Drive: ${df.drive_url}`;
          const tags = ['google-drive', subj.toLowerCase().split(' ')[0]];
          addKnowledgeItem({
            externalId: df.drive_file_id,
            source: 'drive',
            title: df.file_name,
            category: subj,
            sourceType: df.mime_type?.includes('pdf') ? 'PDF' : 'URL',
            url: df.drive_url,
            fileName: df.file_name,
            fileSize: `${Math.max(1, Math.round((df.file_size || 0) / 1024))} KB`,
            summary,
            content,
            tags,
            concepts: [subj],
          });
          try {
            const { data: sess } = await supabase.auth.getSession();
            const token = sess?.session?.access_token;
            if (token) {
              await fetch('/api/graph/ingest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  source: 'drive',
                  externalId: df.drive_file_id,
                  title: df.file_name,
                  category: subj,
                  summary,
                  content,
                  tags,
                  url: df.drive_url,
                }),
              });
            }
          } catch {
            // Non-blocking graph ingest
          }
        }}
      />

      <ConfirmationDialog
        open={confirmReset}
        title="Reset Black Galaxy Workspace?"
        description="This will restore all default notes, Galaxy Mesh pipelines, and collections."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetWorkspace();
          setConfirmReset(false);
        }}
      />
    </div>
  );
};

// ============================================================================
// 16. CAPTURE MODALS (NOTE, PDF, URL)
// ============================================================================

const CaptureModal = ({ mode, editItem, onClose }) => {
  const { state, addKnowledgeItem, updateKnowledgeItem, addSubject } = useWorkspace();
  const [title, setTitle] = useState(editItem?.title || '');
  const [category, setCategory] = useState(editItem?.category || (state.subjects?.[0]?.name || 'General'));
  const [url, setUrl] = useState(editItem?.url || '');
  const [summary, setSummary] = useState(editItem?.summary || '');
  const [content, setContent] = useState(editItem?.content || '');
  const [fileName, setFileName] = useState(editItem?.fileName || '');

  if (!mode && !editItem) return null;
  const activeType = editItem ? editItem.sourceType : mode === 'upload' ? 'PDF' : mode === 'url' ? 'URL' : 'Note';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const subjName = category.trim() || 'General';
    if (!(state.subjects || []).some((s) => s.name.toLowerCase() === subjName.toLowerCase())) {
      addSubject({ name: subjName, description: '', color: hashColorFor(subjName), icon: '📚', subcategories: [] });
    }
    const payload = {
      title: title.trim(),
      category: subjName,
      sourceType: activeType,
      url,
      fileName: fileName || (activeType === 'PDF' ? `${title.trim().replace(/\s+/g, '_')}.pdf` : ''),
      fileSize: activeType === 'PDF' ? '1.6 MB' : activeType === 'URL' ? 'Web Article' : '12 KB',
      summary: summary.trim() || content.trim().slice(0, 120) || 'Captured in MindGraph.',
      content: content.trim() || summary.trim(),
      tags: [subjName.toLowerCase().split(' ')[0], activeType.toLowerCase()],
      concepts: [subjName]
    };
    if (editItem) updateKnowledgeItem(editItem.id, payload);
    else addKnowledgeItem(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <form onSubmit={handleSubmit} className="w-full max-w-lg rounded-2xl bg-[#0B0B10] border border-white/[0.1] p-5 space-y-3.5 shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">{editItem ? 'Edit Item' : `Add ${activeType}`}</h3>
          <button type="button" onClick={onClose} className="text-[#94A3B8] hover:text-white"><X className="w-4 h-4" /></button>
        </div>

        {activeType === 'PDF' && (
          <input
            type="file"
            accept=".pdf,.txt,.md"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setFileName(f.name);
                if (!title) setTitle(f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
              }
            }}
            className="w-full text-xs text-[#94A3B8] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#F8FAFC] file:text-black file:font-semibold"
          />
        )}

        {activeType === 'URL' && (
          <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" />
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title *" className="px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" />
          <div>
            <input
              type="text"
              list="mindgraph-subject-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Subject (type or pick)..."
              className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]"
            />
            <datalist id="mindgraph-subject-list">
              {(state.subjects || []).map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>
          </div>
        </div>

        <input type="text" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Short summary" className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" />
        <textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Detailed notes or content..." className="w-full px-3 py-2 rounded-lg text-xs bg-black border border-white/[0.08] text-[#F8FAFC]" />

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3.5 py-1.5 rounded-lg text-xs bg-white/[0.05] text-[#94A3B8]">Cancel</button>
          <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black">Save</button>
        </div>
      </form>
    </div>
  );
};

// ============================================================================
// 17. MAIN APP SHELL (PURE BLACK VOID + MATTE GLASS CHROME)
// ============================================================================

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'graph', label: 'Galaxy Mesh', icon: Orbit },
  { id: 'knowledge', label: 'My Knowledge', icon: Library },
  { id: 'subjects', label: 'Subjects', icon: Library },
  { id: 'ask', label: 'Ask MindGraph', icon: Sparkles },
  { id: 'search', label: 'Smart Search', icon: Search },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'collections', label: 'Collections', icon: FolderKanban },
  { id: 'developer', label: 'Developer & Git', icon: FolderKanban },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export default function App() {
  const [state, setState] = useState(() => mindGraphService.load());
  const [showLanding, setShowLanding] = useState(true);
  const [supaUser, setSupaUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setSupaUser(data.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupaUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);
  const [activePage, setActivePage] = useState('graph');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [smartSearchInit, setSmartSearchInit] = useState('');
  const [askPrefill, setAskPrefill] = useState('');
  const [autoSpawnPdf, setAutoSpawnPdf] = useState(false);

  const [selectedDoc, setSelectedDoc] = useState(null);
  const [captureMode, setCaptureMode] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    mindGraphService.save(state);
  }, [state]);

  const supaHydratedRef = useRef<string | null>(null);

  useEffect(() => {
    const uid = supaUser?.id;
    if (!uid) {
      supaHydratedRef.current = null;
      return;
    }
    let cancelled = false;
    loadGraphFromSupabase(uid).then((remote) => {
      if (cancelled) return;
      supaHydratedRef.current = uid;
      if (remote) {
        setState((prev) => ({
          ...prev,
          knowledgeItems: remote.knowledgeItems,
          meshNodes: remote.meshNodes,
          meshWires: remote.meshWires,
        }));
      } else {
        // Fresh account with no saved cloud graph yet: reset to clean default workspace
        setState(getDefaultState());
      }
    });
    return () => {
      cancelled = true;
    };
  }, [supaUser?.id]);

  useEffect(() => {
    const uid = supaUser?.id;
    if (!uid || supaHydratedRef.current !== uid) return;
    const timer = setTimeout(() => {
      syncGraphToSupabase(uid, {
        knowledgeItems: state.knowledgeItems,
        meshNodes: state.meshNodes,
        meshWires: state.meshWires,
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [supaUser?.id, state.knowledgeItems, state.meshNodes, state.meshWires]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const ctxValue = useMemo(
    () => ({
      state,
      addToast,
      addKnowledgeItem: (payload) => {
        const item = { id: `k-${Date.now()}`, createdAt: new Date().toISOString(), author: state.settings.profile.name, ...payload };
        setState((p) => ({ ...p, knowledgeItems: [item, ...p.knowledgeItems] }));
        addToast(`Added "${item.title}" to My Knowledge.`);
      },
      updateKnowledgeItem: (id, updates) => {
        setState((p) => ({ ...p, knowledgeItems: p.knowledgeItems.map((i) => (i.id === id ? { ...i, ...updates } : i)) }));
        addToast('Item updated.');
      },
      deleteKnowledgeItem: (id) => {
        setState((p) => ({
          ...p,
          knowledgeItems: p.knowledgeItems.filter((i) => i.id !== id),
          collections: p.collections.map((c) => ({ ...c, itemIds: c.itemIds.filter((x) => x !== id) }))
        }));
        if (supaUser?.id) deleteGraphRecord('knowledge_items', supaUser.id, id);
        addToast('Item deleted.');
      },
      addMeshNode: (node) => {
        setState((p) => ({ ...p, meshNodes: [...p.meshNodes, node] }));
      },
      updateMeshNode: (id, updates) => {
        setState((p) => ({
          ...p,
          meshNodes: p.meshNodes.map((n) => (n.id === id ? { ...n, ...updates } : n))
        }));
      },
      deleteMeshNode: (id) => {
        setState((p) => ({
          ...p,
          meshNodes: p.meshNodes.filter((n) => n.id !== id),
          meshWires: p.meshWires.filter((w) => w.source !== id && w.target !== id)
        }));
        if (supaUser?.id) deleteGraphRecord('graph_nodes', supaUser.id, id);
        addToast('Node removed from Galaxy Mesh.');
      },
      addMeshWire: (source, target, color = '#E2E8F0') => {
        setState((p) => {
          if (p.meshWires.some((w) => w.source === source && w.target === target)) return p;
          return { ...p, meshWires: [...p.meshWires, { id: `w-${Date.now()}`, source, target, color }] };
        });
        addToast('Energy cable connected!');
      },
      deleteMeshWire: (id) => {
        setState((p) => ({ ...p, meshWires: p.meshWires.filter((w) => w.id !== id) }));
        if (supaUser?.id) deleteGraphRecord('graph_edges', supaUser.id, id);
        addToast('Cable disconnected.');
      },
      acceptDiscovery: (id) => {
        const d = state.discoveries.find((x) => x.id === id);
        if (!d) return;
        setState((p) => {
          const nextWires = [...p.meshWires];
          if (d.sourceNodeId && d.targetNodeId && !nextWires.some((w) => w.source === d.sourceNodeId && w.target === d.targetNodeId)) {
            nextWires.push({ id: `w-${Date.now()}`, source: d.sourceNodeId, target: d.targetNodeId, color: '#38BDF8' });
          }
          return {
            ...p,
            meshWires: nextWires,
            discoveries: p.discoveries.map((x) => (x.id === id ? { ...x, status: 'accepted' } : x))
          };
        });
        addToast(d.sourceNodeId ? 'Cosmic bridge wired onto Galaxy Mesh!' : 'Discovery accepted.');
      },
      dismissDiscovery: (id) => {
        setState((p) => ({ ...p, discoveries: p.discoveries.map((x) => (x.id === id ? { ...x, status: 'dismissed' } : x)) }));
      },
      createConversation: (title) => {
        const id = `conv-${Date.now()}`;
        setState((p) => ({ ...p, conversations: [{ id, title, updatedAt: new Date().toISOString(), messages: [] }, ...p.conversations] }));
        return id;
      },
      deleteConversation: (id) => {
        setState((p) => ({ ...p, conversations: p.conversations.filter((c) => c.id !== id) }));
      },
      appendMessages: (cid, msgs) => {
        setState((p) => ({
          ...p,
          conversations: p.conversations.map((c) => (c.id === cid ? { ...c, messages: [...c.messages, ...msgs] } : c))
        }));
      },
      addSearchHistory: (q) => {
        setState((p) => ({ ...p, searchHistory: [q, ...p.searchHistory.filter((x) => x !== q)].slice(0, 8) }));
      },
      clearSearchHistory: () => setState((p) => ({ ...p, searchHistory: [] })),
      addSubject: (subj) => {
        const clean = subj.name.trim();
        if (!clean) return;
        setState((p) => {
          const existing = p.subjects || [];
          if (existing.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return p;
          return {
            ...p,
            subjects: [
              {
                id: `subj-${Date.now()}`,
                createdAt: new Date().toISOString(),
                subcategories: [],
                description: '',
                icon: '📚',
                color: hashColorFor(clean),
                ...subj,
                name: clean,
              },
              ...existing,
            ],
          };
        });
        addToast(`Subject "${clean}" created.`);
      },
      updateSubject: (id, patch) => {
        setState((p) => {
          const oldSubj = (p.subjects || []).find((s) => s.id === id);
          const nextSubjects = (p.subjects || []).map((s) => (s.id === id ? { ...s, ...patch } : s));
          const nextItems =
            oldSubj && patch.name && patch.name !== oldSubj.name
              ? p.knowledgeItems.map((it) => (it.category === oldSubj.name ? { ...it, category: patch.name } : it))
              : p.knowledgeItems;
          return { ...p, subjects: nextSubjects, knowledgeItems: nextItems };
        });
        addToast('Subject updated.');
      },
      deleteSubject: (id) => {
        setState((p) => ({ ...p, subjects: (p.subjects || []).filter((s) => s.id !== id) }));
        addToast('Subject deleted.');
      },
      moveItemSubject: (itemId, newSubjectName) => {
        setState((p) => ({
          ...p,
          knowledgeItems: p.knowledgeItems.map((it) => (it.id === itemId ? { ...it, category: newSubjectName } : it)),
        }));
        addToast(`Moved item to "${newSubjectName}".`);
      },
      connectKnowledgeItems: (src, tgt) => {
        setState((p) => {
          const nodes = [...p.meshNodes];
          const ensureNode = (item, offsetX) => {
            const existing = nodes.find((n) => n.id === item.id || n.label === item.title);
            if (existing) return existing.id;
            const nid = `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
            nodes.push({
              id: nid,
              type: item.sourceType === 'PDF' ? 'pdf' : 'concept',
              label: item.title,
              x: 120 + offsetX,
              y: 120 + (nodes.length % 4) * 160,
              data: { category: item.category || 'General', description: item.summary || '' },
            });
            return nid;
          };
          const fromId = ensureNode(src, 0);
          const toId = ensureNode(tgt, 320);
          const wireExists = p.meshWires.some((w) => w.source === fromId && w.target === toId);
          const wires = wireExists ? p.meshWires : [...p.meshWires, { id: `w-${Date.now()}`, source: fromId, target: toId, color: '#E4E4E7' }];
          return { ...p, meshNodes: nodes, meshWires: wires };
        });
        addToast(`Connected "${src.title}" → "${tgt.title}" on Galaxy Mesh.`);
      },
      createCollection: (col) => {
        setState((p) => ({ ...p, collections: [{ id: `col-${Date.now()}`, itemIds: [], ...col }, ...p.collections] }));
        addToast(`Collection "${col.name}" created.`);
      },
      deleteCollection: (id) => {
        setState((p) => ({ ...p, collections: p.collections.filter((c) => c.id !== id) }));
        addToast('Collection deleted.');
      },
      addItemToCollection: (cid, iid) => {
        setState((p) => ({
          ...p,
          collections: p.collections.map((c) => (c.id === cid && !c.itemIds.includes(iid) ? { ...c, itemIds: [...c.itemIds, iid] } : c))
        }));
      },
      removeItemFromCollection: (cid, iid) => {
        setState((p) => ({
          ...p,
          collections: p.collections.map((c) => (c.id === cid ? { ...c, itemIds: c.itemIds.filter((x) => x !== iid) } : c))
        }));
      },
      updateSettings: (partial) => setState((p) => ({ ...p, settings: { ...p.settings, ...partial } })),
      resetWorkspace: () => {
        setState(mindGraphService.reset());
        addToast('Workspace reset to Black Galaxy defaults.');
      }
    }),
    [state, addToast]
  );

  const accent = ACCENT_PRESETS[state.settings.appearance.accent] || ACCENT_PRESETS.starlight;
  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  const handleSpawnDocOnMesh = (doc) => {
    const type = doc.sourceType === 'PDF' ? 'PDF_INPUT' : doc.sourceType === 'URL' ? 'URL_INPUT' : 'NOTE_INPUT';
    ctxValue.addMeshNode({
      id: `m-doc-${Date.now()}`,
      type,
      label: doc.sourceType === 'PDF' ? 'Virtual PDF Scanner' : doc.title.slice(0, 22),
      x: 80 + (state.meshNodes.length % 4) * 35,
      y: 120 + (state.meshNodes.length % 4) * 35,
      data: {
        fileName: doc.fileName || `${doc.title}.pdf`,
        title: doc.title,
        url: doc.url || '',
        snippet: doc.summary,
        fileSize: doc.fileSize || '1.4 MB',
        pages: doc.pages || 8,
        category: doc.category,
        extractedConcepts: doc.concepts || ['Semantic Graph']
      }
    });
    setActivePage('graph');
    addToast(`Spawned "${doc.title}" onto the Galaxy Mesh!`);
  };

  return (
    <WorkspaceContext.Provider value={ctxValue}>
      <div className="min-h-screen bg-[#000000] text-[#F8FAFC] flex font-sans antialiased relative">
        <BlackGalaxyBackdrop
          mode={state.settings.appearance.bgMode || 'deep-galaxy'}
          accentKey={state.settings.appearance.accent || 'starlight'}
        />
        {showLanding ? (
          <LandingPage
            onEnterApp={(tab) => {
              if (tab) setActivePage(tab);
              setShowLanding(false);
            }}
          />
        ) : !supaUser ? (
          <AuthGate onBack={() => setShowLanding(true)} onToast={addToast} />
        ) : (
        <>

        {/* Desktop Sidebar */}
        <aside
          className={`hidden md:flex flex-col bg-[#06060A]/85 backdrop-blur-xl border-r border-white/[0.08] z-20 transition-all duration-200 shrink-0 ${
            collapsed ? 'w-16' : 'w-60'
          }`}
        >
          <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <MindGraphLogo size={26} accent={accent.primary} />
              {!collapsed && <span className="text-sm font-semibold tracking-tight truncate text-[#F8FAFC]">MindGraph</span>}
            </div>
            <button onClick={() => setCollapsed((v) => !v)} className="p-1 rounded text-[#94A3B8] hover:text-white">
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActivePage(item.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-white/[0.09] text-[#F8FAFC] border border-white/[0.16] shadow-sm'
                      : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: active ? accent.primary : undefined }} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Bottom Profile & Account Switcher */}
          <div className="p-3 border-t border-white/[0.08] space-y-2">
            <button
              onClick={() => setActivePage('settings')}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-[#0B0B10] hover:bg-white/[0.06] border border-white/[0.08] text-left"
            >
              <div className="w-7 h-7 rounded-full bg-white/[0.12] border border-white/[0.2] flex items-center justify-center text-xs font-bold text-[#F8FAFC] shrink-0 uppercase">
                {(supaUser?.email || state.settings.profile.name || 'A')[0]}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F8FAFC] truncate">
                    {supaUser?.email || state.settings.profile.name}
                  </p>
                  <p className="text-[10px] text-[#38BDF8] truncate">Supabase Account</p>
                </div>
              )}
            </button>
            {!collapsed && (
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  setState(getDefaultState());
                  addToast('Signed out. Sign in with another account.');
                }}
                className="w-full py-1.5 rounded-lg bg-black hover:bg-white/[0.06] border border-white/[0.08] text-[11px] text-[#94A3B8] hover:text-white transition-colors"
              >
                Sign Out / Switch Account
              </button>
            )}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div className="w-64 bg-[#06060A] border-r border-white/[0.08] h-full p-3 flex flex-col">
              <div className="flex justify-between items-center pb-3 mb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-2"><MindGraphLogo size={24} accent={accent.primary} /><span className="text-sm font-semibold">MindGraph</span></div>
                <button onClick={() => setMobileOpen(false)}><X className="w-4 h-4 text-[#94A3B8]" /></button>
              </div>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setActivePage(item.id); setMobileOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium ${activePage === item.id ? 'bg-white/[0.1] text-white' : 'text-[#94A3B8]'}`}
                  >
                    <Icon className="w-4 h-4" /> {item.label}
                  </button>
                );
              })}
            </div>
            <div className="flex-1 bg-black/75" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0 z-10">
          {/* Topbar */}
          <header className="h-14 px-4 sm:px-6 border-b border-white/[0.08] bg-[#06060A]/80 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="md:hidden p-1.5 rounded-lg bg-[#0B0B10] border border-white/[0.08]"><Menu className="w-4 h-4" /></button>
              <span className="text-sm font-semibold text-[#F8FAFC]">{currentNav.label}</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!globalSearch.trim()) return;
                setSmartSearchInit(globalSearch.trim());
                setGlobalSearch('');
                setActivePage('search');
              }}
              className="hidden sm:flex items-center relative max-w-md w-full"
            >
              <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search constellation..."
                className="w-full pl-9 pr-10 py-1.5 rounded-xl text-xs bg-black/90 border border-white/[0.08] text-[#F8FAFC] focus:outline-none focus:border-white/[0.25]"
              />
              <span className="absolute right-2.5 text-[10px] text-[#71717A]">⌘K</span>
            </form>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCaptureMode('note')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F8FAFC] hover:bg-white text-black"
              >
                <Plus className="w-3.5 h-3.5" /> Quick Add
              </button>
              <button
                onClick={() => setActivePage('discover')}
                className="p-2 rounded-xl bg-[#0B0B10] border border-white/[0.08] text-[#94A3B8] hover:text-white hover:border-white/[0.2] relative"
                title="Cosmic Signals"
              >
                <Bell className="w-4 h-4" />
                <span className="w-2 h-2 rounded-full bg-[#38BDF8] absolute top-1.5 right-1.5" />
              </button>
            </div>
          </header>

          {/* Active Page */}
          <main className="flex-1 p-4 sm:p-5 max-w-[1520px] w-full mx-auto">
            {activePage === 'dashboard' && (
              <DashboardPage
                onNavigate={setActivePage}
                onLaunchPdfScanner={() => {
                  setAutoSpawnPdf(true);
                  setActivePage('graph');
                }}
                onSelectItem={setSelectedDoc}
                onOpenCapture={() => setCaptureMode('note')}
              />
            )}
            {activePage === 'graph' && (
              <GalaxyMeshPage
                autoSpawnPdf={autoSpawnPdf}
                onClearAutoSpawn={() => setAutoSpawnPdf(false)}
                onAskConcept={(prompt) => {
                  setAskPrefill(prompt);
                  setActivePage('ask');
                }}
              />
            )}
            {activePage === 'knowledge' && (
              <MyKnowledgePage
                selectedItem={selectedDoc}
                onSelectItem={setSelectedDoc}
                onOpenModal={setCaptureMode}
                onEditItem={setEditItem}
                onDeleteItem={setDeleteTarget}
                onSpawnOnMesh={handleSpawnDocOnMesh}
              />
            )}
            {activePage === 'ask' && (
              <AskMindGraphPage
                prefillPrompt={askPrefill}
                onClearPrefill={() => setAskPrefill('')}
                onOpenDoc={(doc) => {
                  setSelectedDoc(doc);
                  setActivePage('knowledge');
                }}
              />
            )}
            {activePage === 'search' && (
              <SmartSearch
                initialQuery={smartSearchInit}
                onClearInitial={() => setSmartSearchInit('')}
                knowledgeItems={state.knowledgeItems}
                meshNodes={state.meshNodes}
                subjects={state.subjects || []}
                collections={state.collections}
                searchHistory={state.searchHistory}
                onAddSearchHistory={ctxValue.addSearchHistory}
                onClearSearchHistory={ctxValue.clearSearchHistory}
                onOpenDoc={(doc) => {
                  setSelectedDoc(doc);
                  setActivePage('knowledge');
                }}
                onMoveItemSubject={ctxValue.moveItemSubject}
                onAddToCollection={ctxValue.addItemToCollection}
                onConnectItems={ctxValue.connectKnowledgeItems}
                onNavigateMesh={() => setActivePage('graph')}
              />
            )}
            {activePage === 'discover' && <DiscoverPage />}
            {activePage === 'collections' && (
              <CollectionsPage
                onOpenDoc={(doc) => {
                  setSelectedDoc(doc);
                  setActivePage('knowledge');
                }}
              />
            )}
            {activePage === 'subjects' && (
              <SubjectManager
                subjects={state.subjects || []}
                knowledgeItems={state.knowledgeItems}
                onAddSubject={ctxValue.addSubject}
                onUpdateSubject={ctxValue.updateSubject}
                onDeleteSubject={ctxValue.deleteSubject}
                onMoveItemSubject={ctxValue.moveItemSubject}
                onOpenCapture={() => setCaptureMode('note')}
              />
            )}
            {activePage === 'developer' && <DeveloperHub onToast={addToast} />}
            {activePage === 'settings' && <SettingsPage />}
          </main>
        </div>

        <CaptureModal mode={captureMode} editItem={editItem} onClose={() => { setCaptureMode(null); setEditItem(null); }} />
        <ConfirmationDialog
          open={!!deleteTarget}
          title="Delete Knowledge Item?"
          description={`Remove "${deleteTarget?.title}" from your MindGraph library?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            ctxValue.deleteKnowledgeItem(deleteTarget.id);
            if (selectedDoc?.id === deleteTarget.id) setSelectedDoc(null);
            setDeleteTarget(null);
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        </>
        )}
      </div>
    </WorkspaceContext.Provider>
  );
}