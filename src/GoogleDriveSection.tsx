import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import type { SubjectItem } from './SubjectManager';

interface GoogleDriveSectionProps {
  subjects: SubjectItem[];
  onImportToKnowledge: (driveFile: any) => void;
  onToast?: (msg: string) => void;
}

export const GoogleDriveSection: React.FC<GoogleDriveSectionProps> = ({
  subjects,
  onImportToKnowledge,
  onToast,
}) => {
  const [status, setStatus] = useState<{
    connected: boolean;
    configured?: boolean;
    needsReconnect?: boolean;
    email?: string;
    storageQuota?: { usage?: string; limit?: string };
    configError?: string;
  }>({ connected: false });
  const [loading, setLoading] = useState(false);

  const [showConfigForm, setShowConfigForm] = useState(false);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [redirectUri, setRedirectUri] = useState(`${window.location.origin}/api/drive/callback`);
  const [savingConfig, setSavingConfig] = useState(false);

  const [selectedSubject, setSelectedSubject] = useState(subjects[0]?.name || 'General');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerResults, setPickerResults] = useState<any[]>([]);
  const [previewFile, setPreviewFile] = useState<any | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncText, setLastSyncText] = useState('');

  const getToken = async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || '';
  };

  const fetchStatus = async () => {
    const token = await getToken();
    if (!token) return;
    try {
      const res = await fetch('/api/drive/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ connected: false, configError: data.error });
        return;
      }
      setStatus(data);
    } catch (err: any) {
      setStatus({ connected: false, configError: err?.message });
    }
  };

  const loadSavedDriveFiles = async () => {
    const { data } = await supabase
      .from('drive_files')
      .select('*')
      .order('upload_date', { ascending: false });
    if (data) setDriveFiles(data);
  };

  useEffect(() => {
    fetchStatus();
    loadSavedDriveFiles();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Reset Drive state when user account changes, then reload for the new account
      setStatus({ connected: false });
      setDriveFiles([]);
      setPickerResults([]);
      setPreviewFile(null);
      setClientId('');
      setClientSecret('');
      setLastSyncText('');
      if (session?.user) {
        fetchStatus();
        loadSavedDriveFiles();
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId.trim() || !clientSecret.trim()) return;
    setSavingConfig(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/drive/config', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clientId: clientId.trim(),
          clientSecret: clientSecret.trim(),
          redirectUri: redirectUri.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast?.(data.error || 'Failed to save Google Drive config');
        return;
      }
      onToast?.('Google Drive API credentials saved in Supabase!');
      setClientSecret('');
      setShowConfigForm(false);
      fetchStatus();
    } finally {
      setSavingConfig(false);
    }
  };

  const handleConnect = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/drive/auth-url', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        onToast?.(data.error || 'Failed to start Google OAuth');
        return;
      }
      window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    const token = await getToken();
    await fetch('/api/drive/disconnect', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setStatus({ connected: false });
    onToast?.('Google Drive disconnected.');
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    try {
      const token = await getToken();
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('subject', selectedSubject || 'General');
      const res = await fetch('/api/drive/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        onToast?.(data.error || 'Upload failed');
        return;
      }
      onToast?.(`Uploaded "${uploadFile.name}" to MindGraph/${selectedSubject}/`);
      setUploadFile(null);
      onImportToKnowledge(data.file);
      loadSavedDriveFiles();
    } finally {
      setUploading(false);
    }
  };

  const searchDrivePicker = async (q = pickerQuery) => {
    const token = await getToken();
    const res = await fetch(`/api/drive/files?q=${encodeURIComponent(q)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setPickerResults(data.files || []);
  };

  const handleImportFile = async (fileObj: any) => {
    const token = await getToken();
    const res = await fetch('/api/drive/import', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        files: [fileObj],
        subject: selectedSubject || 'General',
      }),
    });
    const data = await res.json();
    if (res.ok && data.imported?.[0]) {
      onToast?.(`Imported "${fileObj.name}" into ${selectedSubject}`);
      onImportToKnowledge(data.imported[0]);
      loadSavedDriveFiles();
    } else {
      onToast?.(data.error || 'Import failed');
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/drive/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setLastSyncText(`Synced (${data.updatedCount} changes) • ${new Date().toLocaleTimeString()}`);
        loadSavedDriveFiles();
      } else {
        onToast?.(data.error || 'Sync failed');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleRemoveReference = async (driveFileId: string, deleteFromDrive: boolean) => {
    const token = await getToken();
    await fetch(`/api/drive/files/${driveFileId}?deleteFromDrive=${deleteFromDrive}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    onToast?.(deleteFromDrive ? 'Deleted from MindGraph and Google Drive.' : 'Removed from MindGraph (kept in Google Drive).');
    loadSavedDriveFiles();
  };

  const formatBytes = (b?: string | number) => {
    const n = Number(b || 0);
    if (!n) return '0 B';
    if (n > 1e9) return `${(n / 1e9).toFixed(2)} GB`;
    if (n > 1e6) return `${(n / 1e6).toFixed(1)} MB`;
    return `${Math.round(n / 1024)} KB`;
  };

  return (
    <div className="p-5 rounded-2xl bg-[#0B0B10]/90 backdrop-blur-xl border border-white/[0.08] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Google Drive Cloud Storage</h2>
          <p className="text-[11px] text-[#94A3B8]">
            {status.connected
              ? `Connected: ${status.email}`
              : status.needsReconnect
              ? `Authorization expired (${status.email}) — please reconnect`
              : 'Connect Google Drive with OAuth 2.0 (drive.file scope)'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowConfigForm((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-black border border-white/[0.12] text-xs text-[#A1A1AA] hover:text-white"
          >
            {showConfigForm ? 'Close API Config' : status.configured ? 'Edit API Config' : 'Configure API'}
          </button>
          {status.connected ? (
            <>
              <button
                onClick={handleSync}
                disabled={syncing}
                className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs text-[#F4F4F5]"
              >
                {syncing ? 'Syncing...' : 'Sync Drive'}
              </button>
              <button
                onClick={handleConnect}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg bg-black border border-white/[0.12] text-xs text-[#E4E4E7] hover:text-white"
              >
                Switch Account
              </button>
              <button
                onClick={handleDisconnect}
                className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-400"
              >
                Disconnect
              </button>
            </>
          ) : (
            <button
              onClick={handleConnect}
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold"
            >
              {status.needsReconnect ? 'Reconnect Google Drive' : 'Connect Google Drive'}
            </button>
          )}
        </div>
      </div>

      {status.configError && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
          {status.configError}
        </div>
      )}

      {showConfigForm && (
        <form onSubmit={handleSaveConfig} className="p-4 rounded-xl bg-black/80 border border-white/[0.1] space-y-3">
          <p className="text-xs font-semibold text-[#F4F4F5]">Manual Google Drive OAuth 2.0 Credentials (Saved in Supabase)</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="Google Client ID (*.apps.googleusercontent.com)"
              className="px-3 py-2 rounded-lg bg-[#06060A] border border-white/[0.12] text-xs text-[#F4F4F5]"
            />
            <input
              type="password"
              required
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder="Google Client Secret"
              className="px-3 py-2 rounded-lg bg-[#06060A] border border-white/[0.12] text-xs text-[#F4F4F5]"
            />
          </div>
          <input
            type="text"
            value={redirectUri}
            onChange={(e) => setRedirectUri(e.target.value)}
            placeholder="Redirect URI"
            className="w-full px-3 py-2 rounded-lg bg-[#06060A] border border-white/[0.12] text-[11px] font-mono text-[#A1A1AA]"
          />
          <button
            type="submit"
            disabled={savingConfig}
            className="px-4 py-1.5 rounded-lg bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold"
          >
            {savingConfig ? 'Saving...' : 'Save Credentials to Supabase'}
          </button>
        </form>
      )}

      {status.connected && status.storageQuota && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/70 border border-white/[0.06] text-[11px] text-[#A1A1AA]">
          <span>
            Drive Storage: {formatBytes(status.storageQuota.usage)} / {formatBytes(status.storageQuota.limit)}
          </span>
          {lastSyncText && <span className="text-[#E4E4E7]">{lastSyncText}</span>}
        </div>
      )}

      {status.connected && (
        <>
          {/* Upload to Drive + Import from Drive */}
          <form onSubmit={handleUpload} className="p-4 rounded-xl bg-black/70 border border-white/[0.08] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F4F4F5]">Upload to Google Drive</span>
              <button
                type="button"
                onClick={() => {
                  setPickerOpen((v) => !v);
                  if (!pickerOpen) searchDrivePicker('');
                }}
                className="px-3 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[11px] text-[#E4E4E7]"
              >
                {pickerOpen ? 'Close Drive Picker' : 'Import from Drive'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="sm:col-span-2 text-xs text-[#94A3B8] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#F4F4F5] file:text-[#050507] file:font-semibold"
              />
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#06060A] border border-white/[0.12] text-xs text-[#F4F4F5]"
              >
                <option value="General">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={!uploadFile || uploading}
              className="px-4 py-2 rounded-lg bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold disabled:opacity-50"
            >
              {uploading ? 'Uploading...' : `Upload to MindGraph/${selectedSubject}/`}
            </button>
          </form>

          {/* Drive Import Picker */}
          {pickerOpen && (
            <div className="p-4 rounded-xl bg-black/80 border border-white/[0.1] space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && searchDrivePicker()}
                  placeholder="Search your Google Drive files..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#06060A] border border-white/[0.12] text-xs text-[#F4F4F5]"
                />
                <button
                  type="button"
                  onClick={() => searchDrivePicker()}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.1] text-xs text-white"
                >
                  Search
                </button>
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5">
                {pickerResults.length === 0 ? (
                  <p className="text-[11px] text-[#71717A]">No matching files found.</p>
                ) : (
                  pickerResults.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#06060A] border border-white/[0.06] text-xs"
                    >
                      <div className="min-w-0">
                        <p className="text-[#F4F4F5] truncate">{f.name}</p>
                        <p className="text-[10px] text-[#71717A]">{f.mimeType} • {formatBytes(f.size)}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewFile(f)}
                          className="px-2 py-1 rounded bg-white/[0.06] text-[10px] text-[#A1A1AA]"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleImportFile(f)}
                          className="px-2.5 py-1 rounded bg-[#F4F4F5] text-[#050507] text-[10px] font-semibold"
                        >
                          Import
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {previewFile && (
                <div className="p-3 rounded-lg bg-[#09090D] border border-white/[0.1] text-[11px] flex items-center justify-between">
                  <span className="text-[#E4E4E7] truncate">Selected: {previewFile.name}</span>
                  <a
                    href={previewFile.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-purple-300 hover:underline shrink-0"
                  >
                    Open in Google Drive ↗
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Synced Drive Files List */}
          {driveFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                Synced Drive Files ({driveFiles.length})
              </p>
              {driveFiles.map((df) => (
                <div
                  key={df.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-black/70 border border-white/[0.06] text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#F4F4F5] truncate">{df.file_name}</p>
                    <p className="text-[10px] text-[#71717A]">
                      {df.subject_id} • {formatBytes(df.file_size)} • Status: {df.processing_status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={df.drive_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded bg-white/[0.06] text-[10px] text-[#E4E4E7] hover:bg-white/[0.14]"
                    >
                      Open in Drive
                    </a>
                    <button
                      onClick={() => handleRemoveReference(df.drive_file_id, false)}
                      className="px-2 py-1 rounded bg-black border border-white/[0.1] text-[10px] text-[#A1A1AA] hover:text-white"
                      title="Removes reference from MindGraph only"
                    >
                      Remove Ref
                    </button>
                    <button
                      onClick={() => handleRemoveReference(df.drive_file_id, true)}
                      className="px-2 py-1 rounded bg-red-500/10 text-[10px] text-red-400 hover:bg-red-500/20"
                      title="Permanently deletes from Google Drive"
                    >
                      Delete in Drive
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
