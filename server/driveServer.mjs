import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { registerGraphRoutes } from './graphRoutes.mjs';

// Load .env relative to this file so it works from any working directory
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const PORT = Number(process.env.DRIVE_SERVER_PORT || 5175);
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/markdown',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) cb(null, true);
    else cb(new Error(`Unsupported file type: ${file.mimetype}`));
  },
});

const supabaseAdmin =
  SUPABASE_URL && SUPABASE_SERVICE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
        auth: { persistSession: false },
      })
    : null;

const app = express();
app.use(express.json());

function getRedirectUri(req) {
  if (process.env.GOOGLE_REDIRECT_URI) return process.env.GOOGLE_REDIRECT_URI;
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}/api/drive/callback`;
}

async function getUserDriveConfig(userId, req) {
  if (supabaseAdmin && userId) {
    const { data } = await supabaseAdmin
      .from('google_drive_config')
      .select('client_id, client_secret, redirect_uri')
      .eq('user_id', userId)
      .single();
    if (data?.client_id && data?.client_secret) {
      return {
        clientId: data.client_id,
        clientSecret: data.client_secret,
        redirectUri: data.redirect_uri || (req ? getRedirectUri(req) : ''),
      };
    }
  }
  if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
    return {
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      redirectUri: req ? getRedirectUri(req) : '',
    };
  }
  return null;
}

function ensureConfigured(res) {
  if (!SUPABASE_SERVICE_KEY) {
    res.status(503).json({
      error: 'Missing SUPABASE_SERVICE_ROLE_KEY on server.',
    });
    return false;
  }
  return true;
}

async function requireUser(req, res) {
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Supabase admin client not configured (missing SUPABASE_SERVICE_ROLE_KEY).' });
    return null;
  }
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) {
    res.status(401).json({ error: 'Missing Supabase session token' });
    return null;
  }
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: 'Invalid or expired Supabase session' });
    return null;
  }
  return data.user;
}

async function getValidGoogleToken(userId, cfg) {
  const { data: row, error } = await supabaseAdmin
    .from('google_drive_tokens')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !row) return null;

  const expiresAt = new Date(row.expires_at).getTime();
  if (Date.now() < expiresAt - 60_000) {
    return row;
  }

  if (!cfg) return { ...row, expired: true };

  // Refresh expired access_token using refresh_token
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      refresh_token: row.refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    return { ...row, expired: true };
  }
  const refreshed = await res.json();
  const nextExpires = new Date(Date.now() + (refreshed.expires_in || 3600) * 1000).toISOString();

  await supabaseAdmin
    .from('google_drive_tokens')
    .update({
      access_token: refreshed.access_token,
      expires_at: nextExpires,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);

  return { ...row, access_token: refreshed.access_token, expires_at: nextExpires };
}

async function findOrCreateFolder(accessToken, name, parentId = null) {
  const qParts = [
    `name = '${name.replace(/'/g, "\\'")}'`,
    `mimeType = 'application/vnd.google-apps.folder'`,
    'trashed = false',
  ];
  if (parentId) qParts.push(`'${parentId}' in parents`);

  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(qParts.join(' and '))}&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  const created = await createRes.json();
  return created.id;
}

// 0. Save manual Google OAuth credentials in Supabase (per user)
app.post('/api/drive/config', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const { clientId, clientSecret, redirectUri } = req.body || {};
  if (!clientId?.trim() || !clientSecret?.trim()) {
    return res.status(400).json({ error: 'Client ID and Client Secret are required.' });
  }

  const { error } = await supabaseAdmin.from('google_drive_config').upsert({
    user_id: user.id,
    client_id: clientId.trim(),
    client_secret: clientSecret.trim(),
    redirect_uri: (redirectUri || '').trim(),
    updated_at: new Date().toISOString(),
  });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ saved: true });
});

// 1. Generate Google OAuth 2.0 URL
app.get('/api/drive/auth-url', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const cfg = await getUserDriveConfig(user.id, req);
  if (!cfg) {
    return res.status(400).json({ error: 'Please save your Google Client ID and Client Secret first.' });
  }

  const state = Buffer.from(JSON.stringify({ uid: user.id, ts: Date.now() })).toString('base64url');
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email',
    access_type: 'offline',
    prompt: 'select_account consent',
    state,
  });

  res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
});

// 2. OAuth 2.0 Callback (stores tokens server-side only)
app.get('/api/drive/callback', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const { code, state, error } = req.query;
  if (error || !code || !state) {
    return res.redirect('/?drive=error');
  }

  try {
    const parsed = JSON.parse(Buffer.from(String(state), 'base64url').toString('utf8'));
    const userId = parsed.uid;
    const cfg = await getUserDriveConfig(userId, req);
    if (!cfg) return res.redirect('/?drive=missing_config');

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token) {
      return res.redirect('/?drive=token_error');
    }

    // Fetch Google user email & initial Drive Changes startPageToken
    const [aboutRes, changesRes] = await Promise.all([
      fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }),
      fetch('https://www.googleapis.com/drive/v3/changes/startPageToken', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }),
    ]);
    const aboutData = await aboutRes.json();
    const changesData = await changesRes.json();

    await supabaseAdmin.from('google_drive_tokens').upsert({
      user_id: userId,
      google_email: aboutData?.user?.emailAddress || '',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || '',
      expires_at: new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString(),
      scope: tokens.scope || '',
      changes_page_token: changesData?.startPageToken || '',
      updated_at: new Date().toISOString(),
    });

    res.redirect('/?drive=connected');
  } catch {
    res.redirect('/?drive=error');
  }
});

// 3. Connection Status & Storage Quota
app.get('/api/drive/status', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const cfg = await getUserDriveConfig(user.id, req);
  const row = await getValidGoogleToken(user.id, cfg);
  if (!row) {
    return res.json({ connected: false, configured: Boolean(cfg) });
  }
  if (row.expired) {
    return res.json({ connected: false, configured: Boolean(cfg), needsReconnect: true, email: row.google_email });
  }

  const aboutRes = await fetch(
    'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName),storageQuota(limit,usage)',
    { headers: { Authorization: `Bearer ${row.access_token}` } }
  );
  if (aboutRes.status === 401) {
    return res.json({ connected: false, needsReconnect: true, email: row.google_email });
  }
  const about = await aboutRes.json();
  res.json({
    connected: true,
    configured: Boolean(cfg),
    email: about?.user?.emailAddress || row.google_email,
    displayName: about?.user?.displayName || '',
    storageQuota: about?.storageQuota || null,
  });
});

// 4. Disconnect & Revoke
app.post('/api/drive/disconnect', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const cfg = await getUserDriveConfig(user.id, req);
  const row = await getValidGoogleToken(user.id, cfg);
  if (row?.access_token) {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(row.access_token)}`, {
      method: 'POST',
    }).catch(() => {});
  }
  await supabaseAdmin.from('google_drive_tokens').delete().eq('user_id', user.id);
  res.json({ disconnected: true });
});

// 5. Upload File to MindGraph/<Subject>/ on Google Drive
app.post('/api/drive/upload', upload.single('file'), async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const cfg = await getUserDriveConfig(user.id, req);
  const tokenRow = await getValidGoogleToken(user.id, cfg);
  if (!tokenRow || tokenRow.expired) {
    return res.status(401).json({ error: 'Google Drive not connected or token expired. Please reconnect.' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  const subject = (req.body.subject || 'General').trim();
  const subcategory = (req.body.subcategory || '').trim();
  const rootId = await findOrCreateFolder(tokenRow.access_token, 'MindGraph');
  const folderId = await findOrCreateFolder(tokenRow.access_token, subject, rootId);

  // Duplicate check in destination folder
  const dupQ = `name = '${req.file.originalname.replace(/'/g, "\\'")}' and '${folderId}' in parents and trashed = false`;
  const dupRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(dupQ)}&fields=files(id,name,webViewLink)`,
    { headers: { Authorization: `Bearer ${tokenRow.access_token}` } }
  );
  const dupData = await dupRes.json();
  if (dupData.files && dupData.files.length > 0) {
    return res.status(409).json({
      error: `File "${req.file.originalname}" already exists in MindGraph/${subject}/`,
      existingFile: dupData.files[0],
    });
  }

  const boundary = `mindgraph_${Date.now()}`;
  const metadata = JSON.stringify({
    name: req.file.originalname,
    parents: [folderId],
  });
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Type: ${req.file.mimetype}\r\n\r\n`),
    req.file.buffer,
    Buffer.from(`\r\n--${boundary}--`),
  ]);

  const upRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenRow.access_token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  const driveFile = await upRes.json();
  if (!upRes.ok) {
    return res.status(upRes.status).json({ error: driveFile?.error?.message || 'Drive upload failed' });
  }

  // Extract text for plain-text formats; mark binary docs cleanly
  let extractedText = '';
  let processingStatus = 'processed';
  if (req.file.mimetype.startsWith('text/')) {
    extractedText = req.file.buffer.toString('utf8').slice(0, 50000);
  } else if (req.file.mimetype === 'application/pdf') {
    extractedText = `PDF document: ${req.file.originalname} (${Math.round(req.file.size / 1024)} KB)`;
    processingStatus = 'indexed_metadata';
  } else {
    processingStatus = 'stored_in_drive';
  }

  const { data: savedRow, error: dbErr } = await supabaseAdmin
    .from('drive_files')
    .upsert({
      user_id: user.id,
      drive_file_id: driveFile.id,
      file_name: driveFile.name,
      mime_type: driveFile.mimeType,
      file_size: Number(driveFile.size || req.file.size),
      drive_url: driveFile.webViewLink || `https://drive.google.com/file/d/${driveFile.id}/view`,
      subject_id: subject,
      subcategory_id: subcategory,
      processing_status: processingStatus,
      extracted_text: extractedText,
      last_modified_date: driveFile.modifiedTime || new Date().toISOString(),
    })
    .select()
    .single();

  if (dbErr) {
    return res.status(500).json({ error: dbErr.message });
  }

  res.json({ file: savedRow });
});

// 6. List / Search Drive Files for Import Picker
app.get('/api/drive/files', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const cfg = await getUserDriveConfig(user.id, req);
  const tokenRow = await getValidGoogleToken(user.id, cfg);
  if (!tokenRow || tokenRow.expired) {
    return res.status(401).json({ error: 'Google Drive not connected or token expired.' });
  }

  const qText = String(req.query.q || '').trim();
  const qParts = ['trashed = false', "mimeType != 'application/vnd.google-apps.folder'"];
  if (qText) qParts.push(`name contains '${qText.replace(/'/g, "\\'")}'`);

  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(qParts.join(' and '))}&pageSize=30&fields=files(id,name,mimeType,size,webViewLink,modifiedTime)`,
    { headers: { Authorization: `Bearer ${tokenRow.access_token}` } }
  );
  const data = await listRes.json();
  res.json({ files: data.files || [] });
});

// 7. Import Selected Drive Files into MindGraph
app.post('/api/drive/import', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const cfg = await getUserDriveConfig(user.id, req);
  const tokenRow = await getValidGoogleToken(user.id, cfg);
  if (!tokenRow || tokenRow.expired) {
    return res.status(401).json({ error: 'Google Drive not connected or token expired.' });
  }

  const { files = [], subject = 'General', subcategory = '' } = req.body;
  const imported = [];

  for (const f of files) {
    let extractedText = '';
    let processingStatus = 'indexed_metadata';

    if (f.mimeType === 'application/vnd.google-apps.document') {
      const exp = await fetch(
        `https://www.googleapis.com/drive/v3/files/${f.id}/export?mimeType=text/plain`,
        { headers: { Authorization: `Bearer ${tokenRow.access_token}` } }
      );
      if (exp.ok) {
        extractedText = (await exp.text()).slice(0, 50000);
        processingStatus = 'processed';
      }
    } else if (String(f.mimeType || '').startsWith('text/')) {
      const dl = await fetch(
        `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`,
        { headers: { Authorization: `Bearer ${tokenRow.access_token}` } }
      );
      if (dl.ok) {
        extractedText = (await dl.text()).slice(0, 50000);
        processingStatus = 'processed';
      }
    }

    const { data: row } = await supabaseAdmin
      .from('drive_files')
      .upsert({
        user_id: user.id,
        drive_file_id: f.id,
        file_name: f.name,
        mime_type: f.mimeType,
        file_size: Number(f.size || 0),
        drive_url: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
        subject_id: subject,
        subcategory_id: subcategory,
        processing_status: processingStatus,
        extracted_text: extractedText,
        last_modified_date: f.modifiedTime || new Date().toISOString(),
      })
      .select()
      .single();

    if (row) imported.push(row);
  }

  res.json({ imported });
});

// 8. Sync via Google Drive Changes API
app.post('/api/drive/sync', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const cfg = await getUserDriveConfig(user.id, req);
  const tokenRow = await getValidGoogleToken(user.id, cfg);
  if (!tokenRow || tokenRow.expired) {
    return res.status(401).json({ error: 'Google Drive not connected or token expired.' });
  }

  let pageToken = tokenRow.changes_page_token;
  if (!pageToken) {
    const startRes = await fetch('https://www.googleapis.com/drive/v3/changes/startPageToken', {
      headers: { Authorization: `Bearer ${tokenRow.access_token}` },
    });
    const startData = await startRes.json();
    pageToken = startData.startPageToken;
  }

  const chRes = await fetch(
    `https://www.googleapis.com/drive/v3/changes?pageToken=${encodeURIComponent(pageToken)}&fields=newStartPageToken,changes(fileId,removed,file(name,trashed,modifiedTime,webViewLink))`,
    { headers: { Authorization: `Bearer ${tokenRow.access_token}` } }
  );
  const chData = await chRes.json();
  let updatedCount = 0;

  for (const ch of chData.changes || []) {
    if (ch.removed || ch.file?.trashed) {
      await supabaseAdmin
        .from('drive_files')
        .update({ is_deleted_in_drive: true, processing_status: 'deleted_in_drive' })
        .eq('user_id', user.id)
        .eq('drive_file_id', ch.fileId);
      updatedCount++;
    } else if (ch.file) {
      await supabaseAdmin
        .from('drive_files')
        .update({
          file_name: ch.file.name,
          last_modified_date: ch.file.modifiedTime || new Date().toISOString(),
          drive_url: ch.file.webViewLink,
        })
        .eq('user_id', user.id)
        .eq('drive_file_id', ch.fileId);
      updatedCount++;
    }
  }

  if (chData.newStartPageToken) {
    await supabaseAdmin
      .from('google_drive_tokens')
      .update({ changes_page_token: chData.newStartPageToken, updated_at: new Date().toISOString() })
      .eq('user_id', user.id);
  }

  res.json({ synced: true, updatedCount });
});

// 9. Remove MindGraph Reference (or optionally delete from Drive)
app.delete('/api/drive/files/:driveFileId', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const user = await requireUser(req, res);
  if (!user) return;

  const { driveFileId } = req.params;
  const deleteFromDrive = req.query.deleteFromDrive === 'true';

  if (deleteFromDrive) {
    const cfg = await getUserDriveConfig(user.id, req);
  const tokenRow = await getValidGoogleToken(user.id, cfg);
    if (tokenRow && !tokenRow.expired) {
      await fetch(`https://www.googleapis.com/drive/v3/files/${driveFileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenRow.access_token}` },
      });
    }
  }

  await supabaseAdmin
    .from('drive_files')
    .delete()
    .eq('user_id', user.id)
    .eq('drive_file_id', driveFileId);

  res.json({ removed: true, deletedFromDrive: deleteFromDrive });
});

registerGraphRoutes(app, { supabaseAdmin, requireUser });

// Global JSON error handler (catches multer file-size/type errors cleanly)
app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err?.message || 'Bad request' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`MindGraph Google Drive API server running on http://localhost:${PORT}`);
});
