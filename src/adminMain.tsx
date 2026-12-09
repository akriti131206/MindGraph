import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { AdminPanel } from './AdminPanel';

const AdminShell = () => {
  const [toast, setToast] = useState('');
  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  return (
    <div className="min-h-screen bg-black text-[#F8FAFC] p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">MindGraph Admin Console</h1>
            <p className="text-xs text-[#94A3B8]">Standalone Admin & API Gateway</p>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[#38BDF8]">
            Isolated Admin URL
          </span>
        </div>
        <AdminPanel onToast={notify} />
      </div>
      {toast && (
        <div className="fixed bottom-5 right-5 px-4 py-2.5 rounded-xl bg-[#050507] border border-white/[0.15] text-xs text-[#F8FAFC] shadow-2xl">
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
