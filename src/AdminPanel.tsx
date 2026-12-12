import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';

// ============================================================================
// INLINE SVG ICONS (MATCHING BLACK GALAXY THEME — ZERO EXTERNAL DEPS)
// ============================================================================

const makeIcon = (paths: React.ReactNode) => ({
  className = 'w-4 h-4',
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
  >
    {paths}
  </svg>
);

const ShieldIcon = makeIcon(<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />);
const LockIcon = makeIcon(
  <>
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </>
);
const ActivityIcon = makeIcon(<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />);
const DatabaseIcon = makeIcon(
  <>
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M3 5V19A9 3 0 0 0 21 19V5" />
    <path d="M3 12A9 3 0 0 0 21 12" />
  </>
);
const TerminalIcon = makeIcon(
  <>
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" x2="20" y1="19" y2="19" />
  </>
);
const SparklesIcon = makeIcon(
  <>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    <path d="M20 3v4" />
    <path d="M22 5h-4" />
  </>
);
const RefreshIcon = makeIcon(
  <>
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M8 16H3v5" />
  </>
);
const CopyIcon = makeIcon(
  <>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </>
);
const PlayIcon = makeIcon(<polygon points="6 3 20 12 6 21 6 3" />);
const KeyIcon = makeIcon(
  <>
    <circle cx="7.5" cy="15.5" r="5.5" />
    <path d="m21 2-9.6 9.6" />
    <path d="m15.5 7.5 3 3L22 7l-3-3" />
  </>
);
const SearchIcon = makeIcon(
  <>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </>
);

const MindGraphLogo = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="shrink-0">
    <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="#06060A" stroke="rgba(255,255,255,0.14)" strokeWidth="1.4" />
    <path d="M9 21L16 9.5L23 21" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 21L23 21" stroke="#38BDF8" strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity="0.85" />
    <circle cx="16" cy="9.5" r="2.6" fill="#F8FAFC" />
    <circle cx="9" cy="21" r="2.3" fill="#38BDF8" />
    <circle cx="23" cy="21" r="2.3" fill="#A78BFA" />
  </svg>
);

// ============================================================================
// TYPES & PRESETS
// ============================================================================

type AdminTab = 'overview' | 'explorer' | 'gateway' | 'diagnostics';
type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestHistoryEntry {
  id: string;
  method: HttpMethod;
  url: string;
  status: string;
  timestamp: string;
}

interface ProbeResult {
  name: string;
  endpoint: string;
  ok: boolean;
  status: string;
  latencyMs: number;
}

const SUPABASE_TABLES = [
  { id: 'knowledge_items', label: 'Knowledge Items', select: 'id,title,category,source,created_at' },
  { id: 'graph_nodes', label: 'Graph Nodes', select: 'id,label,type,created_at' },
  { id: 'graph_edges', label: 'Graph Edges', select: 'id,source,target,color,created_at' },
  { id: 'git_projects', label: 'Git Projects', select: 'id,repo_name,language,is_private,updated_at' },
  { id: 'user_secrets', label: 'User Secrets (Meta)', select: 'id,key_name,provider,created_at' },
  { id: 'drive_files', label: 'Drive Files', select: 'id,file_name,processing_status,file_size,created_at' },
  { id: 'google_drive_config', label: 'Drive Config', select: 'id,user_id,folder_name,updated_at' },
];

export const AdminPanel: React.FC<{ onToast?: (msg: string) => void }> = ({ onToast }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [passError, setPassError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Session state
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string>('');

  // Overview Probes
  const [probes, setProbes] = useState<ProbeResult[]>([]);
  const [probing, setProbing] = useState(false);

  // Supabase Explorer
  const [selectedTable, setSelectedTable] = useState(SUPABASE_TABLES[0].id);
  const [tableRows, setTableRows] = useState<any[]>([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [explorerView, setExplorerView] = useState<'table' | 'json'>('table');

  // API Gateway Console
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/git_projects?select=*`);
  const [bearerToken, setBearerToken] = useState('');
  const [bodyText, setBodyText] = useState('{\n  \n}');
  const [sending, setSending] = useState(false);
  const [statusLine, setStatusLine] = useState('');
  const [responseText, setResponseText] = useState('');
  const [history, setHistory] = useState<RequestHistoryEntry[]>([]);

  // Graph & AI Diagnostics
  const [diagQuestion, setDiagQuestion] = useState('Summarize the key topics in my knowledge graph.');
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagResult, setDiagResult] = useState<string>('');
  const [bridgesLoading, setBridgesLoading] = useState(false);
  const [bridgesResult, setBridgesResult] = useState<string>('');

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      setSessionEmail(data.session?.user?.email ?? null);
      setSessionToken(data.session?.access_token ?? '');
    };
    loadSession();
    const { data: listener } = supabase.auth.onAuthStateChange((_e, sess) => {
      setSessionEmail(sess?.user?.email ?? null);
      setSessionToken(sess?.access_token ?? '');
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const runHealthProbes = async () => {
    setProbing(true);
    const targets = [
      {
        name: 'Express Drive API',
        endpoint: '/api/drive/status',
        headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {},
      },
      {
        name: 'Knowledge Graph API',
        endpoint: '/api/graph/query?q=test',
        headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {},
      },
      {
        name: 'Supabase REST Gateway',
        endpoint: `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/`,
        headers: {
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
        },
      },
    ];

    const results: ProbeResult[] = [];
    for (const t of targets) {
      const t0 = performance.now();
      try {
        const res = await fetch(t.endpoint, { headers: t.headers as Record<string, string> });
        const latencyMs = Math.round(performance.now() - t0);
        results.push({
          name: t.name,
          endpoint: t.endpoint,
          ok: res.status < 500,
          status: `${res.status} ${res.statusText || 'OK'}`,
          latencyMs,
        });
      } catch {
        results.push({
          name: t.name,
          endpoint: t.endpoint,
          ok: false,
          status: 'Unreachable',
          latencyMs: Math.round(performance.now() - t0),
        });
      }
    }
    setProbes(results);
    setProbing(false);
  };

  useEffect(() => {
    if (unlocked) {
      runHealthProbes();
    }
  }, [unlocked, sessionToken]);

  const fetchTableData = async (tableId = selectedTable) => {
    setTableLoading(true);
    setTableError('');
    const meta = SUPABASE_TABLES.find((t) => t.id === tableId) || SUPABASE_TABLES[0];
    try {
      const headers: Record<string, string> = {
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      };
      const token = bearerToken.trim() || sessionToken;
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/${meta.id}?select=${meta.select}&limit=50`,
        { headers }
      );
      const data = await res.json();
      if (!res.ok) {
        setTableError(data?.message || data?.error || `HTTP ${res.status}`);
        setTableRows([]);
      } else {
        setTableRows(Array.isArray(data) ? data : []);
      }
    } catch (err: any) {
      setTableError(err?.message || 'Failed to query table');
      setTableRows([]);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    if (unlocked && activeTab === 'explorer') {
      fetchTableData(selectedTable);
    }
  }, [unlocked, activeTab, selectedTable]);

  const filteredRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return tableRows;
    return tableRows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [tableRows, tableSearch]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === 'gg11') {
      setUnlocked(true);
      setPassError('');
      setPasscode('');
      notify('Admin Console unlocked.');
    } else {
      setPassError('Incorrect admin password.');
    }
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setStatusLine('');
    setResponseText('');
    const t0 = performance.now();
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      const effectiveToken = bearerToken.trim() || (url.startsWith('/api/') || url.includes('supabase.co') ? sessionToken : '');
      if (effectiveToken) {
        headers['Authorization'] = `Bearer ${effectiveToken}`;
      }
      if (url.includes('supabase.co')) {
        headers['apikey'] = import.meta.env.VITE_SUPABASE_ANON_KEY;
      }

      const res = await fetch(url, {
        method,
        headers,
        body: method === 'GET' || method === 'DELETE' ? undefined : bodyText,
      });
      const elapsed = Math.round(performance.now() - t0);
      const status = `${res.status} ${res.statusText} • ${elapsed} ms`;
      setStatusLine(status);
      setHistory((prev) => [
        { id: `${Date.now()}`, method, url, status, timestamp: new Date().toLocaleTimeString() },
        ...prev.slice(0, 7),
      ]);
      const text = await res.text();
      try {
        setResponseText(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setResponseText(text || '(empty response)');
      }
    } catch (err: any) {
      setStatusLine('Network / Request Error');
      setResponseText(err?.message || String(err));
    } finally {
      setSending(false);
    }
  };

  const runAskDiagnostic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagQuestion.trim()) return;
    setDiagLoading(true);
    setDiagResult('');
    try {
      const res = await fetch('/api/graph/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
        },
        body: JSON.stringify({ question: diagQuestion.trim() }),
      });
      const data = await res.json();
      setDiagResult(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setDiagResult(err?.message || 'Diagnostic request failed');
    } finally {
      setDiagLoading(false);
    }
  };

  const runBridgeScan = async () => {
    setBridgesLoading(true);
    setBridgesResult('');
    try {
      const res = await fetch('/api/graph/bridges', {
        headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {},
      });
      const data = await res.json();
      setBridgesResult(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setBridgesResult(err?.message || 'Bridge scan failed');
    } finally {
      setBridgesLoading(false);
    }
  };

  // ============================================================================
  // LOCKED GATE (BLACK GALAXY MATTE GLASS)
  // ============================================================================

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto mt-14 p-7 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <MindGraphLogo size={36} />
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC] tracking-tight">MindGraph Admin Gateway</h2>
            <p className="text-xs text-[#94A3B8]">Authenticate to access Black Galaxy system controls.</p>
          </div>
        </div>

        <form onSubmit={handleUnlock} className="space-y-3.5">
          <div className="relative">
            <LockIcon className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter admin password..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/90 border border-white/[0.1] text-xs text-[#F8FAFC] focus:outline-none focus:border-white/[0.3]"
            />
          </div>
          {passError && <p className="text-xs text-red-400">{passError}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#F8FAFC] text-black text-xs font-semibold hover:bg-white shadow-lg shadow-white/10 transition-all"
          >
            Unlock Command Center
          </button>
        </form>
      </div>
    );
  }

  // ============================================================================
  // UNLOCKED ADVANCED BLACK GALAXY ADMIN CONSOLE
  // ============================================================================

  const navTabs: { id: AdminTab; label: string; icon: React.FC<{ className?: string; style?: React.CSSProperties }> }[] = [
    { id: 'overview', label: 'System Telemetry', icon: ActivityIcon },
    { id: 'explorer', label: 'Supabase Explorer', icon: DatabaseIcon },
    { id: 'gateway', label: 'API Gateway', icon: TerminalIcon },
    { id: 'diagnostics', label: 'Graph & AI', icon: SparklesIcon },
  ];

  const columns = filteredRows.length > 0 ? Object.keys(filteredRows[0]) : [];

  return (
    <div className="space-y-5">
      {/* Top Navigation & Session Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-1.5">
          {navTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                  active
                    ? 'bg-white/[0.1] text-[#F8FAFC] border border-white/[0.16] shadow-sm'
                    : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" style={{ color: active ? '#38BDF8' : undefined }} />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B0B10] border border-white/[0.08] text-[11px]">
            <span className={`w-2 h-2 rounded-full ${sessionEmail ? 'bg-[#34D399]' : 'bg-[#F59E0B]'}`} />
            <span className="text-[#CBD5E1] truncate max-w-[180px]">
              {sessionEmail ? sessionEmail : 'No Supabase Session'}
            </span>
          </div>
          <button
            onClick={() => setUnlocked(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black hover:bg-white/[0.06] border border-white/[0.1] text-xs text-[#94A3B8] hover:text-white transition-colors"
          >
            <LockIcon className="w-3.5 h-3.5" /> Lock
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: SYSTEM TELEMETRY                                               */}
      {/* ===================================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {probes.map((p) => (
              <div
                key={p.name}
                className="p-4 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F8FAFC]">{p.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                      p.ok
                        ? 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/30'
                    }`}
                  >
                    {p.ok ? 'ONLINE' : 'DOWN'}
                  </span>
                </div>
                <p className="text-[11px] text-[#94A3B8] font-mono truncate">{p.endpoint}</p>
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-[11px]">
                  <span className="text-[#CBD5E1]">{p.status}</span>
                  <span className="text-[#38BDF8] font-mono">{p.latencyMs} ms</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                  <ShieldIcon className="w-4 h-4 text-[#38BDF8]" /> Environment & Proxy Status
                </h3>
                <button
                  onClick={runHealthProbes}
                  disabled={probing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-[#F8FAFC]"
                >
                  <RefreshIcon className={`w-3 h-3 ${probing ? 'animate-spin' : ''}`} /> Re-probe
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                  <span className="text-[#94A3B8]">Supabase URL</span>
                  <span className="text-[#F8FAFC] font-mono text-[11px] truncate max-w-[260px]">
                    {import.meta.env.VITE_SUPABASE_URL || 'Not configured'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                  <span className="text-[#94A3B8]">Supabase Anon Key</span>
                  <span className="text-[#34D399] font-mono text-[11px]">
                    {import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Configured' : 'Missing'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                  <span className="text-[#94A3B8]">Active Auth JWT</span>
                  <span className="text-[#38BDF8] font-mono text-[11px]">
                    {sessionToken ? `${sessionToken.slice(0, 16)}...` : 'None (sign in on main app)'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#94A3B8]">API Proxy Target</span>
                  <span className="text-[#F8FAFC] font-mono text-[11px]">/api/* → localhost:5175</span>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3">
              <h3 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                <KeyIcon className="w-4 h-4 text-[#A78BFA]" /> Quick Actions
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Jump directly into table inspection, live API testing, or GraphRAG diagnostics.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={() => setActiveTab('explorer')}
                  className="p-3 rounded-xl bg-[#0B0B10] hover:bg-white/[0.06] border border-white/[0.08] text-left space-y-1"
                >
                  <p className="text-xs font-semibold text-[#F8FAFC]">Inspect Tables</p>
                  <p className="text-[10px] text-[#94A3B8]">Browse Supabase RLS rows</p>
                </button>
                <button
                  onClick={() => setActiveTab('gateway')}
                  className="p-3 rounded-xl bg-[#0B0B10] hover:bg-white/[0.06] border border-white/[0.08] text-left space-y-1"
                >
                  <p className="text-xs font-semibold text-[#F8FAFC]">API Gateway</p>
                  <p className="text-[10px] text-[#94A3B8]">Send REST & Graph calls</p>
                </button>
                <button
                  onClick={() => setActiveTab('diagnostics')}
                  className="p-3 rounded-xl bg-[#0B0B10] hover:bg-white/[0.06] border border-white/[0.08] text-left space-y-1"
                >
                  <p className="text-xs font-semibold text-[#F8FAFC]">GraphRAG Probe</p>
                  <p className="text-[10px] text-[#94A3B8]">Test /api/graph/ask</p>
                </button>
                <a
                  href="/"
                  className="p-3 rounded-xl bg-[#0B0B10] hover:bg-white/[0.06] border border-white/[0.08] text-left space-y-1 block"
                >
                  <p className="text-xs font-semibold text-[#38BDF8]">Open MindGraph →</p>
                  <p className="text-[10px] text-[#94A3B8]">Return to main workspace</p>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: SUPABASE DATA EXPLORER                                         */}
      {/* ===================================================================== */}
      {activeTab === 'explorer' && (
        <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {SUPABASE_TABLES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTable(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    selectedTable === t.id
                      ? 'bg-[#F8FAFC] text-black border-white'
                      : 'bg-[#0B0B10] text-[#94A3B8] border-white/[0.08] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <SearchIcon className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Filter rows..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-black border border-white/[0.1] text-xs text-[#F8FAFC] focus:outline-none focus:border-white/[0.25]"
                />
              </div>
              <div className="flex rounded-lg border border-white/[0.08] bg-black p-0.5">
                <button
                  onClick={() => setExplorerView('table')}
                  className={`px-2.5 py-1 rounded text-[11px] ${explorerView === 'table' ? 'bg-white/[0.12] text-white' : 'text-[#94A3B8]'}`}
                >
                  Table
                </button>
                <button
                  onClick={() => setExplorerView('json')}
                  className={`px-2.5 py-1 rounded text-[11px] ${explorerView === 'json' ? 'bg-white/[0.12] text-white' : 'text-[#94A3B8]'}`}
                >
                  JSON
                </button>
              </div>
              <button
                onClick={() => fetchTableData(selectedTable)}
                className="p-1.5 rounded-lg bg-[#0B0B10] border border-white/[0.1] text-[#94A3B8] hover:text-white"
                title="Refresh"
              >
                <RefreshIcon className={`w-3.5 h-3.5 ${tableLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {tableError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              Query error: {tableError}
            </div>
          )}

          {!tableLoading && filteredRows.length === 0 && !tableError ? (
            <div className="py-10 text-center text-xs text-[#94A3B8]">
              No rows returned for <span className="text-[#F8FAFC] font-mono">{selectedTable}</span> (RLS filters rows to the signed-in user).
            </div>
          ) : explorerView === 'json' ? (
            <pre className="p-4 rounded-xl bg-black border border-white/[0.08] text-[11px] text-[#E2E8F0] font-mono overflow-auto max-h-96">
              {JSON.stringify(filteredRows, null, 2)}
            </pre>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B0B10] text-[10px] uppercase tracking-wider text-[#94A3B8] border-b border-white/[0.08]">
                  <tr>
                    {columns.map((col) => (
                      <th key={col} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] bg-black/60">
                  {filteredRows.map((row, idx) => (
                    <tr key={row.id || idx} className="hover:bg-white/[0.03]">
                      {columns.map((col) => (
                        <td key={col} className="px-3 py-2 text-[11px] text-[#CBD5E1] font-mono max-w-[240px] truncate">
                          {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: API GATEWAY CONSOLE                                            */}
      {/* ===================================================================== */}
      {activeTab === 'gateway' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">API Request Console</h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'Graph: Query', m: 'GET' as HttpMethod, u: '/api/graph/query?q=' },
                  { label: 'Graph: Bridges', m: 'GET' as HttpMethod, u: '/api/graph/bridges' },
                  { label: 'Drive: Status', m: 'GET' as HttpMethod, u: '/api/drive/status' },
                  { label: 'Drive: Files', m: 'GET' as HttpMethod, u: '/api/drive/files' },
                  {
                    label: 'Supa: Projects',
                    m: 'GET' as HttpMethod,
                    u: `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/git_projects?select=*`,
                  },
                  {
                    label: 'Supa: Secrets',
                    m: 'GET' as HttpMethod,
                    u: `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/user_secrets?select=id,key_name,provider,created_at`,
                  },
                  {
                    label: 'GitHub: Repos',
                    m: 'GET' as HttpMethod,
                    u: 'https://api.github.com/user/repos?per_page=10&sort=updated',
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMethod(preset.m);
                      setUrl(preset.u);
                    }}
                    className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[10px] text-[#CBD5E1]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSendRequest} className="space-y-3">
              <div className="flex flex-col md:flex-row gap-2">
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as HttpMethod)}
                  className="px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs font-semibold text-[#38BDF8]"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://... or /api/..."
                  className="flex-1 px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F8FAFC] font-mono"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#F8FAFC] text-black text-xs font-semibold hover:bg-white disabled:opacity-50"
                >
                  <PlayIcon className="w-3 h-3 fill-current" />
                  {sending ? 'Sending...' : 'Send'}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] text-[#94A3B8]">
                    Bearer Token (leave blank to auto-use active Supabase session JWT)
                  </label>
                  {sessionToken && (
                    <button
                      type="button"
                      onClick={() => {
                        setBearerToken(sessionToken);
                        notify('Populated active Supabase JWT.');
                      }}
                      className="text-[10px] text-[#38BDF8] hover:underline"
                    >
                      Use Session JWT
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={bearerToken}
                  onChange={(e) => setBearerToken(e.target.value)}
                  placeholder="Optional custom Bearer token..."
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F8FAFC] font-mono"
                />
              </div>

              {(method === 'POST' || method === 'PATCH') && (
                <div>
                  <label className="block text-[10px] text-[#94A3B8] mb-1">JSON Body</label>
                  <textarea
                    rows={4}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F8FAFC] font-mono"
                  />
                </div>
              )}
            </form>

            {(statusLine || responseText) && (
              <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-[#38BDF8] font-mono">{statusLine}</p>
                  {responseText && (
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(responseText);
                        notify('Response copied to clipboard.');
                      }}
                      className="inline-flex items-center gap-1 text-[10px] text-[#94A3B8] hover:text-white"
                    >
                      <CopyIcon className="w-3 h-3" /> Copy
                    </button>
                  )}
                </div>
                <pre className="p-3.5 rounded-xl bg-black border border-white/[0.08] text-[11px] text-[#E2E8F0] font-mono overflow-auto max-h-80">
                  {responseText}
                </pre>
              </div>
            )}
          </div>

          {/* Request History */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Recent Requests</h3>
            {history.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">Send a request to record telemetry here.</p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      setMethod(h.method);
                      setUrl(h.url);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-[#0B0B10] hover:bg-white/[0.05] border border-white/[0.08] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#38BDF8]">{h.method}</span>
                      <span className="text-[#71717A]">{h.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-[#F8FAFC] font-mono truncate">{h.url}</p>
                    <p className="text-[10px] text-[#94A3B8]">{h.status}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: GRAPH & AI DIAGNOSTICS                                         */}
      {/* ===================================================================== */}
      {activeTab === 'diagnostics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3.5">
            <h3 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
              <SparklesIcon className="w-4 h-4 text-[#38BDF8]" /> GraphRAG Probe (`/api/graph/ask`)
            </h3>
            <form onSubmit={runAskDiagnostic} className="space-y-2.5">
              <textarea
                rows={3}
                value={diagQuestion}
                onChange={(e) => setDiagQuestion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black border border-white/[0.1] text-xs text-[#F8FAFC]"
              />
              <button
                type="submit"
                disabled={diagLoading}
                className="px-4 py-2 rounded-xl bg-[#F8FAFC] text-black text-xs font-semibold hover:bg-white disabled:opacity-50"
              >
                {diagLoading ? 'Querying GraphRAG...' : 'Run GraphRAG Query'}
              </button>
            </form>
            {diagResult && (
              <pre className="p-3 rounded-xl bg-black border border-white/[0.08] text-[11px] text-[#E2E8F0] font-mono overflow-auto max-h-72">
                {diagResult}
              </pre>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Bridge Scanner (`/api/graph/bridges`)</h3>
              <button
                onClick={runBridgeScan}
                disabled={bridgesLoading}
                className="px-3 py-1.5 rounded-xl bg-[#F8FAFC] text-black text-xs font-semibold hover:bg-white disabled:opacity-50"
              >
                {bridgesLoading ? 'Scanning...' : 'Scan Bridges'}
              </button>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Scans your Supabase `graph_nodes` and `graph_edges` for unlinked nodes sharing keywords.
            </p>
            {bridgesResult && (
              <pre className="p-3 rounded-xl bg-black border border-white/[0.08] text-[11px] text-[#E2E8F0] font-mono overflow-auto max-h-72">
                {bridgesResult}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
