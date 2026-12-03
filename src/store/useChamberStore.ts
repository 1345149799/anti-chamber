import { create } from 'zustand';
import type {
  AppSettings,
  BridgeStatus,
  ChatSession,
  PendingPermission,
  ServerWsEvent,
  ThemePreference,
} from '../types';

interface ChamberState {
  wsConnected: boolean;
  status: BridgeStatus;
  settings: AppSettings | null;
  sessions: ChatSession[];
  activeSessionId: string | null;
  activeWorkspacePath: string | null;
  pendingPermissions: PendingPermission[];
  settingsOpen: boolean;
  sidebarOpen: boolean;
  toastError: string | null;

  init: () => void;
  setActiveSession: (id: string | null) => void;
  setActiveWorkspacePath: (cwd: string | null) => void;
  setSettingsOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
  clearError: () => void;

  connectAcp: () => Promise<void>;
  disconnectAcp: () => Promise<void>;
  createSession: (cwd?: string) => Promise<ChatSession | null>;
  deleteSession: (id: string) => Promise<void>;
  sendPrompt: (text: string) => Promise<void>;
  cancelPrompt: () => Promise<void>;
  setMode: (modeId: string) => Promise<void>;
  setModel: (modelId: string) => Promise<void>;
  setConfigOption: (configId: string, value: string) => Promise<void>;
  resolvePermission: (requestId: string, optionId: string | null) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  addWorkspace: (dirPath: string, name?: string) => Promise<void>;
  removeWorkspace: (id: string) => Promise<void>;
  setTheme: (theme: ThemePreference) => void;
}

let wsInstance: WebSocket | null = null;
let reconnectTimer: number | null = null;
let initialized = false;

function applyThemeToDom(theme: ThemePreference) {
  try {
    localStorage.setItem('antichamber.theme', theme);
  } catch {
    // ignore
  }
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
}

export const useChamberStore = create<ChamberState>((set, get) => ({
  wsConnected: false,
  status: { state: 'disconnected', agyPath: '', stderrTail: [] },
  settings: null,
  sessions: [],
  activeSessionId: null,
  activeWorkspacePath: null,
  pendingPermissions: [],
  settingsOpen: false,
  sidebarOpen: true,
  toastError: null,

  init: () => {
    if (initialized) return;
    initialized = true;

    const connectWs = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsInstance = ws;

      ws.onopen = () => {
        set({ wsConnected: true });
      };

      ws.onclose = () => {
        set({ wsConnected: false });
        if (wsInstance === ws) wsInstance = null;
        if (reconnectTimer) window.clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(connectWs, 1800);
      };

      ws.onmessage = (ev) => {
        try {
          const event = JSON.parse(ev.data) as ServerWsEvent;
          if (event.type === 'status') {
            set({ status: event.status });
          } else if (event.type === 'settings') {
            applyThemeToDom(event.settings.theme);
            if (event.settings.monoFont) {
              document.documentElement.style.setProperty(
                '--font-mono',
                `"${event.settings.monoFont}", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
              );
            }
            set((s) => ({
              settings: event.settings,
              activeWorkspacePath: s.activeWorkspacePath || event.settings.workspaces[0]?.path || event.settings.defaultCwd,
            }));
          } else if (event.type === 'sessions') {
            set((s) => ({
              sessions: event.sessions,
              activeSessionId:
                s.activeSessionId && event.sessions.some((x) => x.id === s.activeSessionId)
                  ? s.activeSessionId
                  : event.sessions[0]?.id ?? null,
            }));
          } else if (event.type === 'session_updated') {
            set((s) => {
              const idx = s.sessions.findIndex((x) => x.id === event.session.id);
              const next =
                idx >= 0
                  ? s.sessions.map((x) => (x.id === event.session.id ? event.session : x))
                  : [event.session, ...s.sessions];
              next.sort((a, b) => b.updatedAt - a.updatedAt);
              return { sessions: next };
            });
          } else if (event.type === 'session_deleted') {
            set((s) => {
              const next = s.sessions.filter((x) => x.id !== event.sessionId);
              return {
                sessions: next,
                activeSessionId:
                  s.activeSessionId === event.sessionId ? next[0]?.id ?? null : s.activeSessionId,
              };
            });
          } else if (event.type === 'permission_request') {
            set((s) => ({
              pendingPermissions: [
                ...s.pendingPermissions.filter((p) => p.requestId !== event.permission.requestId),
                event.permission,
              ],
            }));
          } else if (event.type === 'permission_resolved') {
            set((s) => ({
              pendingPermissions: s.pendingPermissions.filter((p) => p.requestId !== event.requestId),
            }));
          } else if (event.type === 'error') {
            set({ toastError: event.message });
          }
        } catch {
          // ignore malformed event
        }
      };
    };

    connectWs();

    // React to OS theme changes when in system mode
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      const theme = get().settings?.theme || 'system';
      if (theme === 'system') applyThemeToDom('system');
    });
  },

  setActiveSession: (id) => set({ activeSessionId: id }),
  setActiveWorkspacePath: (cwd) => set({ activeWorkspacePath: cwd }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  clearError: () => set({ toastError: null }),

  connectAcp: async () => {
    set({ toastError: null });
    const res = await fetch('/api/acp/connect', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) set({ toastError: data.error || '连接 agy acp 失败' });
  },

  disconnectAcp: async () => {
    await fetch('/api/acp/disconnect', { method: 'POST' });
  },

  createSession: async (cwd) => {
    const targetCwd = cwd || get().activeWorkspacePath || get().settings?.defaultCwd;
    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cwd: targetCwd }),
    });
    const data = await res.json();
    if (!res.ok) {
      set({ toastError: data.error || '创建会话失败' });
      return null;
    }
    const session = data.session as ChatSession;
    set((s) => ({
      activeSessionId: session.id,
      sessions: [session, ...s.sessions.filter((x) => x.id !== session.id)],
    }));
    return session;
  },

  deleteSession: async (id) => {
    await fetch(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  sendPrompt: async (text) => {
    let sessionId = get().activeSessionId;
    if (!sessionId) {
      const created = await get().createSession();
      if (!created) return;
      sessionId = created.id;
    }
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      set({ toastError: data.error || '发送失败' });
    }
  },

  cancelPrompt: async () => {
    const sessionId = get().activeSessionId;
    if (!sessionId) return;
    await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/cancel`, { method: 'POST' });
  },

  setMode: async (modeId) => {
    const sessionId = get().activeSessionId;
    if (!sessionId) return;
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modeId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      set({ toastError: data.error || '切换模式失败' });
    }
  },

  setModel: async (modelId) => {
    const sessionId = get().activeSessionId;
    if (!sessionId) return;
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/model`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      set({ toastError: data.error || '切换模型失败' });
    }
  },

  setConfigOption: async (configId, value) => {
    const sessionId = get().activeSessionId;
    if (!sessionId) return;
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ configId, value }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      set({ toastError: data.error || '更新配置失败' });
    }
  },

  resolvePermission: async (requestId, optionId) => {
    await fetch(`/api/permissions/${encodeURIComponent(requestId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ optionId }),
    });
  },

  updateSettings: async (patch) => {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok && data.settings) {
      applyThemeToDom(data.settings.theme);
      set({ settings: data.settings });
    }
  },

  addWorkspace: async (dirPath, name) => {
    const res = await fetch('/api/workspaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: dirPath, name }),
    });
    const data = await res.json();
    if (res.ok && data.workspace) {
      set({ activeWorkspacePath: data.workspace.path, settings: data.settings });
    } else {
      set({ toastError: data.error || '添加项目目录失败' });
    }
  },

  removeWorkspace: async (id) => {
    const res = await fetch(`/api/workspaces/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok && data.settings) {
      set({ settings: data.settings });
    }
  },

  setTheme: (theme) => {
    applyThemeToDom(theme);
    void get().updateSettings({ theme });
  },
}));
