import React, { useState } from 'react';
import { supabase } from './supabaseClient';

interface AuthGateProps {
  onBack?: () => void;
  onToast?: (msg: string) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onBack, onToast }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    const handleGoogleLogin = async () => {
    if (loading || cooldown > 0) return;
    setError('');
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (err) throw err;
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed');
      setLoading(false);
    }
  };

  return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || cooldown > 0) return;
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
        onToast?.('Signed in with Supabase.');
      } else {
        const { error: err } = await supabase.auth.signUp({ email: email.trim(), password });
        if (err) throw err;
        onToast?.('Account created!');
      }
    } catch (err: any) {
      const msg = err?.message || 'Authentication failed';
      if (err?.status === 429 || msg.toLowerCase().includes('rate limit')) {
        setCooldown(60);
        setError('Rate limit reached. Please wait 60s, or disable "Confirm email" in Supabase Auth settings.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (loading || cooldown > 0) return;
    setError('');
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (err) throw err;
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed');
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 min-h-screen w-full flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-md p-7 rounded-3xl bg-[#060608]/90 border border-white/[0.12] backdrop-blur-xl shadow-[0_25px_80px_rgba(0,0,0,0.9)] space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0B0E] border border-white/[0.14] flex items-center justify-center text-[#F4F4F5] font-bold text-sm">
              M
            </div>
            <div>
              <h2 className="text-base font-bold text-[#FAFAFA]">
                {mode === 'login' ? 'Sign In to MindGraph' : 'Create MindGraph Account'}
              </h2>
              <p className="text-[11px] text-[#71717A]">Powered by Supabase Auth</p>
            </div>
          </div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              ← Back
            </button>
          )}
        </div>

        {/* Sign In / Sign Up Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black border border-white/[0.08]">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'login' ? 'bg-[#F4F4F5] text-[#050507]' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); }}
            className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'signup' ? 'bg-[#F4F4F5] text-[#050507]' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading || cooldown > 0}
          className="w-full py-2.5 rounded-xl bg-[#0B0B0E] hover:bg-[#141419] border border-white/[0.14] text-xs font-medium text-[#F4F4F5] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4">
            <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
          </svg>
          Continue with Google (Gmail)
        </button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-white/[0.08]" />
          <span className="text-[10px] uppercase tracking-widest text-[#52525B]">or</span>
          <div className="h-px flex-1 bg-white/[0.08]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F4F4F5] focus:outline-none focus:border-white/[0.35]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F4F4F5] focus:outline-none focus:border-white/[0.35]"
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading || cooldown > 0}
            className="w-full py-2.5 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : cooldown > 0
              ? `Wait ${cooldown}s...`
              : mode === 'login'
              ? 'Sign In'
              : 'Sign Up'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setError('');
          }}
          className="w-full text-center text-xs text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
        >
          {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  );
};
