import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import type { AppSettings, PromptAttachment, ServerWsEvent, WorkspaceFileMatch } from '../src/types.js';
import { AcpBridge } from './acp-bridge.js';
import { loadSettings, pickWorkspaceColor, saveSettings } from './settings-store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3174);
const HOST = process.env.HOST || '127.0.0.1';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.turbo',
  '.cache',
  'coverage',
  'target',
  '__pycache__',
]);

let settings: AppSettings = loadSettings();
const bridge = new AcpBridge(settings.agyPath);

const app = express();
app.use(express.json({ limit: '16mb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(event: ServerWsEvent) {
  const payload = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

bridge.on('status', (status) => broadcast({ type: 'status', status }));
bridge.on('session_updated', (session) => broadcast({ type: 'session_updated', session }));
bridge.on('session_deleted', (sessionId) => broadcast({ type: 'session_deleted', sessionId }));
bridge.on('permission_request', (permission) => broadcast({ type: 'permission_request', permission }));
bridge.on('permission_resolved', (requestId) => broadcast({ type: 'permission_resolved', requestId }));

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'status', status: bridge.getStatus() } satisfies ServerWsEvent));
  ws.send(JSON.stringify({ type: 'settings', settings } satisfies ServerWsEvent));
  ws.send(JSON.stringify({ type: 'sessions', sessions: bridge.getSessions() } satisfies ServerWsEvent));
  for (const permission of bridge.getPendingPermissions()) {
    ws.send(JSON.stringify({ type: 'permission_request', permission } satisfies ServerWsEvent));
  }
});

// Health & state
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: bridge.getStatus() });
});

app.get('/api/state', (_req, res) => {
  res.json({
    status: bridge.getStatus(),
    settings,
    sessions: bridge.getSessions(),
    pendingPermissions: bridge.getPendingPermissions(),
  });
});

// Workspace file search for @file autocomplete
function searchWorkspaceFiles(rootDir: string, query: string, limit = 30): WorkspaceFileMatch[] {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(resolvedRoot)) return [];
  const q = query.trim().toLowerCase();
  const results: WorkspaceFileMatch[] = [];
  const queue: Array<{ dir: string; depth: number }> = [{ dir: resolvedRoot, depth: 0 }];
  let visited = 0;

  while (queue.length > 0 && results.length < limit && visited < 1500) {
    const current = queue.shift()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current.dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      visited += 1;
      if (visited > 1500) break;
      if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) continue;
      const abs = path.join(current.dir, entry.name);
      const rel = path.relative(resolvedRoot, abs).replace(/\\/g, '/');
      if (!q || rel.toLowerCase().includes(q) || entry.name.toLowerCase().includes(q)) {
        results.push({
          name: entry.name,
          relativePath: rel,
          absolutePath: abs,
          isDir: entry.isDirectory(),
        });
        if (results.length >= limit) break;
      }
      if (entry.isDirectory() && current.depth < 5) {
        queue.push({ dir: abs, depth: current.depth + 1 });
      }
    }
  }

  return results.sort((a, b) => Number(a.isDir) - Number(b.isDir) || a.relativePath.length - b.relativePath.length);
}

app.get('/api/files/search', (req, res) => {
  const cwd = String(req.query.cwd || settings.defaultCwd || process.cwd());
  const q = String(req.query.q || '');
  const files = searchWorkspaceFiles(cwd, q, 24);
  res.json({ ok: true, cwd, files });
});

// ACP connection lifecycle
app.post('/api/acp/connect', async (_req, res) => {
  try {
    const status = await bridge.connect();
    res.json({ ok: true, status });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/acp/disconnect', async (_req, res) => {
  await bridge.disconnect();
  res.json({ ok: true, status: bridge.getStatus() });
});

// Settings & Workspaces
app.put('/api/settings', (req, res) => {
  const patch = req.body as Partial<AppSettings>;
  settings = saveSettings({
    ...settings,
    ...patch,
    workspaces: Array.isArray(patch.workspaces) ? patch.workspaces : settings.workspaces,
    sidebarSections: Array.isArray(patch.sidebarSections) ? patch.sidebarSections : settings.sidebarSections,
    sidebarPinLists: Array.isArray(patch.sidebarPinLists) ? patch.sidebarPinLists : settings.sidebarPinLists,
    hiddenSidebarSections: Array.isArray(patch.hiddenSidebarSections)
      ? patch.hiddenSidebarSections
      : settings.hiddenSidebarSections,
    workStatusHiddenSections: Array.isArray(patch.workStatusHiddenSections)
      ? patch.workStatusHiddenSections
      : settings.workStatusHiddenSections,
  });
  if (patch.agyPath && patch.agyPath !== bridge.getStatus().agyPath) {
    bridge.setAgyPath(patch.agyPath);
  }
  broadcast({ type: 'settings', settings });
  res.json({ ok: true, settings });
});

app.post('/api/workspaces', (req, res) => {
  const rawPath = String(req.body?.path || '').trim();
  if (!rawPath) {
    res.status(400).json({ ok: false, error: '路径不能为空' });
    return;
  }
  const normalized = path.resolve(rawPath);
  const existing = settings.workspaces.find((w) => w.path.toLowerCase() === normalized.toLowerCase());
  if (existing) {
    res.json({ ok: true, workspace: existing, settings });
    return;
  }
  const workspace = {
    id: `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(req.body?.name || '').trim() || path.basename(normalized) || normalized,
    path: normalized,
    color: String(req.body?.color || '') || pickWorkspaceColor(settings.workspaces.length),
    addedAt: Date.now(),
    sidebarCollapsed: false,
  };
  settings = saveSettings({
    ...settings,
    workspaces: [...settings.workspaces, workspace],
  });
  broadcast({ type: 'settings', settings });
  res.json({ ok: true, workspace, settings });
});

app.patch('/api/workspaces/:id', (req, res) => {
  const patch = req.body as Partial<{ name: string; color: string; sidebarCollapsed: boolean }>;
  settings = saveSettings({
    ...settings,
    workspaces: settings.workspaces.map((w) =>
      w.id === req.params.id
        ? {
            ...w,
            ...(typeof patch.name === 'string' && patch.name.trim() ? { name: patch.name.trim() } : {}),
            ...(typeof patch.color === 'string' && patch.color.trim() ? { color: patch.color.trim() } : {}),
            ...(typeof patch.sidebarCollapsed === 'boolean' ? { sidebarCollapsed: patch.sidebarCollapsed } : {}),
          }
        : w
    ),
  });
  broadcast({ type: 'settings', settings });
  res.json({ ok: true, settings });
});

app.delete('/api/workspaces/:id', (req, res) => {
  settings = saveSettings({
    ...settings,
    workspaces: settings.workspaces.filter((w) => w.id !== req.params.id),
  });
  broadcast({ type: 'settings', settings });
  res.json({ ok: true, settings });
});

// Sessions
app.post('/api/sessions', async (req, res) => {
  try {
    const cwd = String(req.body?.cwd || settings.defaultCwd || process.cwd());
    const scope = req.body?.scope === 'project' ? 'project' : 'chat';
    const initialPrefs = req.body?.initialPrefs as
      | { modeId?: string; modelId?: string; configValues?: Record<string, string> }
      | undefined;
    const session = await bridge.createSession(cwd, scope, initialPrefs);
    res.json({ ok: true, session });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

app.patch('/api/sessions/:id', (req, res) => {
  const updated = bridge.patchSession(req.params.id, req.body || {});
  if (!updated) {
    res.status(404).json({ ok: false, error: '会话不存在' });
    return;
  }
  res.json({ ok: true, session: updated });
});

app.delete('/api/sessions/:id', (req, res) => {
  bridge.deleteSession(req.params.id);
  res.json({ ok: true });
});

app.post('/api/sessions/:id/prompt', async (req, res) => {
  const text = String(req.body?.text || '').trim();
  const attachments = Array.isArray(req.body?.attachments) ? (req.body.attachments as PromptAttachment[]) : [];
  if (!text && attachments.length === 0) {
    res.status(400).json({ ok: false, error: '消息不能为空' });
    return;
  }
  res.json({ ok: true });
  try {
    await bridge.sendPrompt(req.params.id, text, attachments);
  } catch (err) {
    broadcast({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/sessions/:id/cancel', (req, res) => {
  bridge.cancelPrompt(req.params.id);
  res.json({ ok: true });
});

app.post('/api/sessions/:id/mode', async (req, res) => {
  try {
    const session = await bridge.setSessionMode(req.params.id, String(req.body?.modeId || ''));
    res.json({ ok: true, session });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/sessions/:id/model', async (req, res) => {
  try {
    const session = await bridge.setSessionModel(req.params.id, String(req.body?.modelId || ''));
    res.json({ ok: true, session });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/sessions/:id/config', async (req, res) => {
  try {
    const session = await bridge.setSessionConfig(
      req.params.id,
      String(req.body?.configId || ''),
      String(req.body?.value || '')
    );
    res.json({ ok: true, session });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

// Permissions
app.post('/api/permissions/:requestId', (req, res) => {
  const optionId = req.body?.optionId ? String(req.body.optionId) : null;
  const ok = bridge.resolvePermission(req.params.requestId, optionId);
  res.json({ ok });
});

// Serve built frontend in production (allow .gemini dotfile ancestor dirs)
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { dotfiles: 'allow' }));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile('index.html', { root: distDir, dotfiles: 'allow' });
  });
}

server.listen(PORT, HOST, () => {
  console.log(`[anti-chamber] ACP bridge server listening on http://${HOST}:${PORT}`);
  void bridge.connect().catch((err) => {
    console.warn(`[anti-chamber] Initial agy acp connect failed: ${err instanceof Error ? err.message : String(err)}`);
  });
});
