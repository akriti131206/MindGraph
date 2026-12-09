import React, { useState } from 'react';

export const AdminPanel: React.FC<{ onToast?: (msg: string) => void }> = ({ onToast }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [passError, setPassError] = useState('');

  const [method, setMethod] = useState<'GET' | 'POST' | 'PATCH' | 'DELETE'>('GET');
  const [url, setUrl] = useState(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/git_projects?select=*`);
  const [bearerToken, setBearerToken] = useState('');
  const [bodyText, setBodyText] = useState('{\n  \n}');
  const [sending, setSending] = useState(false);
  const [statusLine, setStatusLine] = useState('');
  const [responseText, setResponseText] = useState('');

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === 'gg11') {
      setUnlocked(true);
      setPassError('');
      setPasscode('');
      notify('Admin Panel unlocked.');
    } else {
      setPassError('Incorrect password.');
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
      if (bearerToken.trim()) {
        headers['Authorization'] = `Bearer ${bearerToken.trim()}`;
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
      setStatusLine(`${res.status} ${res.statusText} • ${elapsed} ms`);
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

  if (!unlocked) {
    return (
      <div className="max-w-sm mx-auto mt-10 p-6 rounded-2xl bg-[#050507]/90 border border-white/[0.1] space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Admin Panel</h2>
          <p className="text-xs text-[#94A3B8]">Enter admin password to continue.</p>
        </div>
        <form onSubmit={handleUnlock} className="space-y-3">
          <input
            type="password"
            required
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Password"
            className="w-full px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
          />
          {passError && <p className="text-xs text-red-400">{passError}</p>}
          <button
            type="submit"
            className="w-full py-2 rounded-lg bg-[#38BDF8] text-black text-xs font-semibold hover:bg-[#7DD3FC]"
          >
            Unlock
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#050507]/90 border border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">API Request Console</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMethod('GET');
                setUrl(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/git_projects?select=*`);
              }}
              className="px-2 py-1 rounded bg-white/[0.06] text-[10px] text-[#94A3B8] hover:text-white"
            >
              Supabase: Git Projects
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('GET');
                setUrl(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/user_secrets?select=id,key_name,provider,created_at`);
              }}
              className="px-2 py-1 rounded bg-white/[0.06] text-[10px] text-[#94A3B8] hover:text-white"
            >
              Supabase: Secrets
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('GET');
                setUrl('https://api.github.com/user/repos?per_page=10&sort=updated');
              }}
              className="px-2 py-1 rounded bg-white/[0.06] text-[10px] text-[#94A3B8] hover:text-white"
            >
              GitHub: Repos
            </button>
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="px-2 py-1 rounded bg-black border border-white/[0.12] text-[10px] text-[#94A3B8] hover:text-white"
            >
              Lock
            </button>
          </div>
        </div>

        <form onSubmit={handleSendRequest} className="space-y-3">
          <div className="flex flex-col md:flex-row gap-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as any)}
              className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs font-semibold text-[#38BDF8]"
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
              placeholder="https://..."
              className="flex-1 px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC] font-mono"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-black text-xs font-semibold hover:bg-[#7DD3FC] disabled:opacity-50"
            >
              {sending ? 'Sending...' : 'Send Request'}
            </button>
          </div>

          <div>
            <label className="block text-[10px] text-[#94A3B8] mb-1">Bearer Token (optional, e.g. GitHub PAT)</label>
            <input
              type="password"
              value={bearerToken}
              onChange={(e) => setBearerToken(e.target.value)}
              placeholder="Bearer token..."
              className="w-full px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC] font-mono"
            />
          </div>

          {(method === 'POST' || method === 'PATCH') && (
            <div>
              <label className="block text-[10px] text-[#94A3B8] mb-1">JSON Body</label>
              <textarea
                rows={4}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC] font-mono"
              />
            </div>
          )}
        </form>

        {(statusLine || responseText) && (
          <div className="space-y-1.5 pt-2">
            <p className="text-[11px] font-medium text-[#38BDF8]">{statusLine}</p>
            <pre className="p-3 rounded-xl bg-black border border-white/[0.08] text-[11px] text-[#E2E8F0] font-mono overflow-auto max-h-80">
              {responseText}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
