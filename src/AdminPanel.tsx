import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import type { Session } from '@supabase/supabase-js';

export const AdminPanel: React.FC<{ onToast?: (msg: string) => void }> = ({ onToast }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authLoading, setAuthLoading] = useState(false);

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

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      if (data.session?.access_token) {
        setBearerToken(data.session.access_token);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, sess) => {
      setSession(sess ?? null);
      if (sess?.access_token) setBearerToken(sess.access_token);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        notify('Admin signed in.');
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        notify('Admin account created.');
      }
    } catch (err: any) {
      notify(err?.message || 'Auth failed');
    } finally {
      setAuthLoading(false);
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

  return (
    <div className="space-y-6">
      {/* Auth & Session Card */}
      <div className="p-5 rounded-2xl bg-[#050507]/90 border border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">Admin Panel — Auth & Session</h2>
            <p className="text-xs text-[#94A3B8]">
              {session ? `Active session: ${session.user.email} (${session.user.id})` : 'Not signed in'}
            </p>
          </div>
          {session && (
            <button
              onClick={() => supabase.auth.signOut()}
              className="px-3 py-1.5 rounded-lg bg-black border border-white/[0.12] text-xs text-[#94A3B8] hover:text-white"
            >
              Sign Out
            </button>
          )}
        </div>

        {!session && (
          <form onSubmit={handleAuth} className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#F8FAFC]"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-black text-xs font-semibold hover:bg-[#7DD3FC]"
            >
              {authLoading ? 'Working...' : authMode === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
              className="px-3 py-2 rounded-lg bg-black border border-white/[0.12] text-xs text-[#94A3B8] hover:text-white"
            >
              Switch to {authMode === 'login' ? 'Sign Up' : 'Sign In'}
            </button>
          </form>
        )}
      </div>

      {/* API Request Console (only visible when authenticated) */}
      {session ? (
      <div className="p-5 rounded-2xl bg-[#050507]/90 border border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">API Request Console</h3>
          <div className="flex flex-wrap gap-1.5">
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
            <label className="block text-[10px] text-[#94A3B8] mb-1">Bearer Token (auto-filled from Supabase session, or paste GitHub PAT)</label>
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
      ) : (
        <div className="p-5 rounded-2xl bg-[#050507]/90 border border-white/[0.08] text-xs text-[#94A3B8]">
          Sign in with your Supabase account above to unlock the Admin API Console.
        </div>
      )}
    </div>
  );
};
