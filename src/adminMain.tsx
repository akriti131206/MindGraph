import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { AdminPanel } from './AdminPanel';

const AdminGalaxyBackdrop = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animId = 0;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.tx = e.clientX / Math.max(1, width);
      mouseRef.current.ty = e.clientY / Math.max(1, height);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);

    const starColors = ['#FFFFFF', '#E4E4E7', '#A1A1AA', '#71717A', '#D4D4D8'];
    const stars = Array.from({ length: 220 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.2 + Math.random() * 0.9,
      r: Math.random() < 0.14 ? 1.4 + Math.random() * 0.7 : 0.45 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.2,
      color: starColors[i % starColors.length],
    }));

    const render = (time: number) => {
      const t = time * 0.001;
      mouseRef.current.x += (mouseRef.current.tx - mouseRef.current.x) * 0.04;
      mouseRef.current.y += (mouseRef.current.ty - mouseRef.current.y) * 0.04;

      const mx = (mouseRef.current.x - 0.5) * 28;
      const my = (mouseRef.current.y - 0.5) * 20;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      const coreGlow = ctx.createRadialGradient(
        width * 0.56 - mx * 0.8,
        height * 0.42 - my * 0.8,
        10,
        width * 0.56 - mx * 0.8,
        height * 0.42 - my * 0.8,
        Math.max(width, height) * 0.5
      );
      coreGlow.addColorStop(0, 'rgba(212, 212, 216, 0.07)');
      coreGlow.addColorStop(0.4, 'rgba(56, 189, 248, 0.035)');
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const sx = (s.x * width - mx * s.z * 0.5 + width) % width;
        const sy = (s.y * height - my * s.z * 0.5 + height) % height;
        const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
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
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />;
};

const AdminShell = () => {
  const [toast, setToast] = useState('');
  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#F8FAFC] relative font-sans antialiased">
      <AdminGalaxyBackdrop />

      <div className="relative z-10 max-w-7xl mx-auto p-5 md:p-8 space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08]">
          <div className="flex items-center gap-3">
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none" className="shrink-0">
              <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="#06060A" stroke="rgba(255,255,255,0.14)" strokeWidth="1.4" />
              <path d="M9 21L16 9.5L23 21" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9 21L23 21" stroke="#38BDF8" strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity="0.85" />
              <circle cx="16" cy="9.5" r="2.6" fill="#F8FAFC" />
              <circle cx="9" cy="21" r="2.3" fill="#38BDF8" />
              <circle cx="23" cy="21" r="2.3" fill="#A78BFA" />
            </svg>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#F8FAFC]">MindGraph Command Console</h1>
              <p className="text-[11px] text-[#94A3B8]">Black Galaxy Admin • Telemetry, Supabase RLS Explorer & API Gateway</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[#38BDF8]">
              Isolated Admin Route
            </span>
            <a
              href="/"
              className="px-3 py-1.5 rounded-xl bg-[#0B0B10] hover:bg-white/[0.08] border border-white/[0.1] text-xs text-[#E4E4E7] transition-colors"
            >
              Back to App
            </a>
          </div>
        </header>

        <AdminPanel onToast={notify} />
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#0B0B10]/95 backdrop-blur-xl border border-white/[0.14] text-xs text-[#F8FAFC] shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AdminShell />
  </React.StrictMode>
);
