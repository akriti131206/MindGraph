import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import type { User } from '@supabase/supabase-js';

interface SecretRow {
  id: string;
  key_name: string;
  key_value: string;
  provider: string;
  created_at: string;
}

interface GitProjectRow {
  id: string;
  repo_name: string;
  repo_url: string;
  description: string;
  language: string;
  is_private: boolean;
  updated_at: string;
}

export const DeveloperHub: React.FC<{ onToast?: (msg: string) => void }> = ({ onToast }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [secrets, setSecrets] = useState<SecretRow[]>([]);
  const [keyName, setKeyName] = useState('GITHUB_PAT');
  const [keyValue, setKeyValue] = useState('');
  const [provider, setProvider] = useState('github');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const [projects, setProjects] = useState<GitProjectRow[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [newRepoName, setNewRepoName] = useState('');
  const [newRepoUrl, setNewRepoUrl] = useState('');
  const [newRepoLang, setNewRepoLang] = useState('');

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      loadSecrets();
      loadProjects();
    } else {
      setSecrets([]);
      setProjects([]);
    }
  }, [user]);

  const loadSecrets = async () => {
    const { data, error } = await supabase
      .from('user_secrets')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setSecrets(data);
  };

  const loadProjects = async () => {
    const { data, error } = await supabase
      .from('git_projects')
      .select('*')
      .order('updated_at', { ascending: false });
    if (!error && data) setProjects(data);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        notify('Signed in with Supabase.');
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        notify('Account created! Check your email if confirmation is enabled.');
      }
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    notify('Signed out.');
  };

  const handleSaveSecret = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !keyName.trim() || !keyValue.trim()) return;
    const { error } = await supabase.from('user_secrets').insert({
      user_id: user.id,
      key_name: keyName.trim(),
      key_value: keyValue.trim(),
      provider,
    });
    if (error) {
      notify(`Error saving secret: ${error.message}`);
      return;
    }
    setKeyValue('');
    notify('Secret key saved to Supabase.');
    loadSecrets();
  };

  const handleDeleteSecret = async (id: string) => {
    const { error } = await supabase.from('user_secrets').delete().eq('id', id);
    if (!error) {
      setSecrets((prev) => prev.filter((s) => s.id !== id));
      notify('Secret key deleted.');
    }
  };

  const handleSyncGitRepos = async () => {
    const ghSecret = secrets.find((s) => s.provider === 'github' || s.key_name.toLowerCase().includes('github'));
    if (!ghSecret) {
      notify('Upload a GitHub PAT secret key first.');
      return;
    }
    if (!user) return;
    setSyncing(true);
    try {
      const res = await fetch('https://api.github.com/user/repos?per_page=20&sort=updated', {
        headers: { Authorization: `Bearer ${ghSecret.key_value}` },
      });
      if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
      const repos = await res.json();
      const rows = repos.map((r: any) => ({
        user_id: user.id,
        repo_name: r.full_name,
        repo_url: r.html_url,
        description: r.description || '',
        language: r.language || 'Unknown',
        is_private: Boolean(r.private),
        updated_at: r.updated_at || new Date().toISOString(),
      }));

      await supabase.from('git_projects').delete().eq('user_id', user.id);
      const { error } = await supabase.from('git_projects').insert(rows);
      if (error) throw error;
      notify(`Synced ${rows.length} GitHub repositories to Supabase.`);
      loadProjects();
    } catch (err: any) {
      notify(err?.message || 'Failed to sync GitHub repos');
    } finally {
      setSyncing(false);
    }
  };

  const handleIngestReposToGraph = async () => {
    if (!projects.length) {
      notify('Sync or add GitHub projects first.');
      return;
    }
    const { data: sess } = await supabase.auth.getSession();
    const token = sess?.session?.access_token;
    if (!token) return;
    setSyncing(true);
    let ingested = 0;
    let wired = 0;
    for (const repo of projects) {
      try {
        const res = await fetch('/api/graph/ingest', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            source: 'github',
            externalId: repo.repo_name,
            title: repo.repo_name,
            category: repo.language || 'Developer',
            summary: repo.description || `GitHub repository (${repo.language || 'Code'})`,
            content: `${repo.repo_name} — ${repo.description || ''}\nURL: ${repo.repo_url}`,
            tags: ['github', (repo.language || 'code').toLowerCase()],
            url: repo.repo_url,
          }),
        });
        if (res.ok) {
          const d = await res.json();
          ingested++;
          wired += (d.newEdges || []).length;
        }
      } catch {
        // Continue remaining repos
      }
    }
    setSyncing(false);
    notify(`Ingested ${ingested} repos into Knowledge Graph (${wired} auto-wired edges).`);
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto mt-10 p-6 rounded-2xl bg-[#060608]/90 border border-white/[0.1] backdrop-blur-xl">
        <h2 className="text-lg font-semibold text-[#F8FAFC] mb-1">
          {authMode === 'login' ? 'Sign in to Developer Hub' : 'Create Developer Account'}
        </h2>
        <p className="text-xs text-[#94A3B8] mb-5">
          Authenticate via Supabase to manage your Git projects and secret keys.
        </p>

        <form onSubmit={handleAuth} className="space-y-3">
          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dev@example.com"
              className="w-full px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#E4E4E7]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#E4E4E7]"
            />
          </div>
          {authError && <p className="text-xs text-red-400">{authError}</p>}
          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-2 rounded-lg bg-[#E4E4E7] text-black font-semibold text-sm hover:bg-[#FFFFFF] transition-colors disabled:opacity-50"
          >
            {authLoading ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        <button
          onClick={() => {
            setAuthMode(authMode === 'login' ? 'signup' : 'login');
            setAuthError('');
          }}
          className="mt-4 w-full text-center text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
        >
          {authMode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#060608]/90 border border-white/[0.08]">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Developer Hub (Supabase)</h2>
          <p className="text-xs text-[#94A3B8]">Signed in as {user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSyncGitRepos}
            disabled={syncing}
            className="px-3 py-1.5 rounded-lg bg-[#E4E4E7] text-black text-xs font-semibold hover:bg-[#FFFFFF] disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync GitHub Repos'}
          </button>
          <button
            onClick={handleIngestReposToGraph}
            disabled={syncing || projects.length === 0}
            className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] text-xs font-medium text-[#F8FAFC] disabled:opacity-40"
          >
            Ingest to Graph
          </button>
          <button
            onClick={handleSignOut}
            className="px-3 py-1.5 rounded-lg bg-black border border-white/[0.12] text-xs text-[#94A3B8] hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Secret Key Upload */}
      <div className="p-5 rounded-2xl bg-[#060608]/90 border border-white/[0.08] space-y-4">
        <h3 className="text-sm font-semibold text-[#F8FAFC]">Secret Key Vault</h3>
        <form onSubmit={handleSaveSecret} className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="Key Name (e.g. GITHUB_PAT)"
            className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
          />
          <select
            value={provider}
            onChange={(e) => {
              const p = e.target.value;
              setProvider(p);
              const defaults: Record<string, string> = {
                github: 'GITHUB_PAT',
                gemini: 'GEMINI_API_KEY',
                openai: 'OPENAI_API_KEY',
                google_drive: 'GOOGLE_DRIVE_KEY',
                other: 'CUSTOM_API_KEY',
              };
              if (defaults[p]) setKeyName(defaults[p]);
            }}
            className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
          >
            <option value="github">GitHub (Repo Sync)</option>
            <option value="gemini">Gemini AI (Ask MindGraph)</option>
            <option value="openai">OpenAI (Ask MindGraph)</option>
            <option value="google_drive">Google Drive (Special Use)</option>
            <option value="other">Other / Custom</option>
          </select>
          <input
            type="password"
            value={keyValue}
            onChange={(e) => setKeyValue(e.target.value)}
            placeholder="Paste secret key..."
            className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.12] text-xs font-medium text-[#F8FAFC]"
          >
            Upload Secret Key
          </button>
        </form>

        {secrets.length === 0 ? (
          <p className="text-xs text-[#71717A]">No secret keys uploaded yet.</p>
        ) : (
          <div className="space-y-2">
            {secrets.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/70 border border-white/[0.06]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F8FAFC]">
                    {s.key_name} <span className="text-[10px] text-[#E4E4E7] ml-1.5 uppercase">{s.provider}</span>
                  </p>
                  <p className="text-[11px] text-[#94A3B8] font-mono truncate">
                    {revealedIds[s.id] ? s.key_value : '••••••••••••••••••••••••'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setRevealedIds((p) => ({ ...p, [s.id]: !p[s.id] }))}
                    className="px-2 py-1 rounded bg-white/[0.06] text-[11px] text-[#94A3B8] hover:text-white"
                  >
                    {revealedIds[s.id] ? 'Hide' : 'Show'}
                  </button>
                  <button
                    onClick={() => handleDeleteSecret(s.id)}
                    className="px-2 py-1 rounded bg-red-500/10 text-[11px] text-red-400 hover:bg-red-500/20"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Developer Git Projects */}
      <div className="p-5 rounded-2xl bg-[#060608]/90 border border-white/[0.08] space-y-4">
        <h3 className="text-sm font-semibold text-[#F8FAFC]">Git Repositories & Projects ({projects.length})</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!user || !newRepoName.trim() || !newRepoUrl.trim()) return;
            const { error } = await supabase.from('git_projects').insert({
              user_id: user.id,
              repo_name: newRepoName.trim(),
              repo_url: newRepoUrl.trim(),
              language: newRepoLang.trim() || 'Unknown',
              description: '',
              is_private: false,
            });
            if (error) {
              notify(`Error adding project: ${error.message}`);
              return;
            }
            setNewRepoName('');
            setNewRepoUrl('');
            setNewRepoLang('');
            notify('Git project added.');
            loadProjects();
          }}
          className="grid grid-cols-1 md:grid-cols-4 gap-2.5"
        >
          <input
            type="text"
            value={newRepoName}
            onChange={(e) => setNewRepoName(e.target.value)}
            placeholder="Repo name (e.g. user/repo)"
            className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
          />
          <input
            type="url"
            value={newRepoUrl}
            onChange={(e) => setNewRepoUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
          />
          <input
            type="text"
            value={newRepoLang}
            onChange={(e) => setNewRepoLang(e.target.value)}
            placeholder="Language (e.g. TypeScript)"
            className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.12] text-xs font-medium text-[#F8FAFC]"
          >
            Add Project
          </button>
        </form>
        {projects.length === 0 ? (
          <p className="text-xs text-[#71717A]">
            No repositories synced yet. Upload your GitHub PAT above and click <strong>Sync GitHub Repos</strong>.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {projects.map((p) => (
              <a
                key={p.id}
                href={p.repo_url}
                target="_blank"
                rel="noreferrer"
                className="block p-4 rounded-xl bg-black/70 border border-white/[0.08] hover:border-[#E4E4E7]/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <p className="text-xs font-semibold text-[#F8FAFC] truncate">{p.repo_name}</p>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-[#94A3B8]">
                    {p.is_private ? 'Private' : 'Public'}
                  </span>
                </div>
                <p className="text-[11px] text-[#94A3B8] line-clamp-2 mb-2">
                  {p.description || 'No description'}
                </p>
                <p className="text-[10px] text-[#E4E4E7]">{p.language}</p>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
