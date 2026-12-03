import { toast } from 'sonner';
import { create } from 'zustand';
import { applyOpenChamberTheme } from '../lib/theme/applyTheme';
import { createPinListId, createSectionId } from '../lib/sidebarSections';
import type {
  AppSettings,
  BridgeStatus,
  ChatSession,
  ContextPanelKind,
  CustomSidebarSection,
  PendingPermission,
  PromptAttachment,
  ServerWsEvent,
  SessionScope,
  SidebarSectionEntry,
  ThemeMode,
  WorkStatusSectionId,
  WorkspaceFileMatch,
} from '../types';

export type SettingsTabId =
  | 'appearance'
  | 'sidebar'
  | 'work-status'
  | 'acp'
  | 'shortcuts'
  | 'providers'
  | 'agents'
  | 'skills'
  | 'mcp'
  | 'git'
  | 'remote'
  | 'extensions';

interface ChamberState {
  wsConnected: boolean;
  status: BridgeStatus;
  settings: AppSettings | null;
  sessions: ChatSession[];
  activeSessionId: string | null;
  activeWorkspacePath: string | null;
  draftScope: SessionScope;
  draftModeId: string | null;
  draftModelId: string | null;
  draftConfigValues: Record<string, string>;
  activeContextPanel: ContextPanelKind | null;
  contextPanelWidth: number;
  pendingPermissions: PendingPermission[];

  sidebarOpen: boolean;
  collapsedSections: Record<string, boolean>;
  showArchived: boolean;

  workStatusOpen: boolean;
  workStatusExpanded: Record<string, boolean>;

  commandPaletteOpen: boolean;
  settingsOpen: boolean;
  settingsTab: SettingsTabId;
  sectionModalOpen: boolean;
  editingSection: CustomSidebarSection | null;

  init: () => void;
  setActiveSession: (id: string | null) => void;
  startNewDraft: (opts?: { scope?: SessionScope; cwd?: string }) => void;
  setActiveWorkspacePath: (cwd: string | null) => void;
  toggleContextPanel: (panel: ContextPanelKind) => void;
  closeContextPanel: () => void;
  setContextPanelWidth: (width: number) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSectionCollapsed: (sectionId: string) => void;
  setShowArchived: (show: boolean) => void;

  setWorkStatusOpen: (open: boolean) => void;
  toggleWorkStatusExpanded: (id: string, current?: boolean) => void;
  toggleWorkStatusSectionHidden: (id: WorkStatusSectionId) => Promise<void>;

  setCommandPaletteOpen: (open: boolean) => void;
  openSettings: (tab?: SettingsTabId) => void;
  setSettingsOpen: (open: boolean) => void;
  setSettingsTab: (tab: SettingsTabId) => void;
  openSectionModal: (section?: CustomSidebarSection | null) => void;
  closeSectionModal: () => void;

  connectAcp: () => Promise<void>;
  disconnectAcp: () => Promise<void>;
  createSession: (cwd?: string) => Promise<ChatSession | null>;
  patchSession: (
    id: string,
    patch: Partial<Pick<ChatSession, 'title' | 'pinned' | 'pinListIds' | 'archived'>>
  ) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  sendPrompt: (text: string, attachments?: PromptAttachment[]) => Promise<void>;
  cancelPrompt: () => Promise<void>;
  setMode: (modeId: string) => Promise<void>;
  setModel: (modelId: string) => Promise<void>;
  setConfigOption: (configId: string, value: string) => Promise<void>;
  resolvePermission: (requestId: string, optionId: string | null) => Promise<void>;

  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
  addWorkspace: (dirPath: string, name?: string, color?: string) => Promise<void>;
  updateWorkspace: (id: string, patch: { name?: string; color?: string; sidebarCollapsed?: boolean }) => Promise<void>;
  removeWorkspace: (id: string) => Promise<void>;

  reorderSidebarSections: (sections: SidebarSectionEntry[]) => Promise<void>;
  saveCustomSection: (section: Omit<CustomSidebarSection, 'id' | 'kind'> & { id?: string }) => Promise<void>;
  deleteCustomSection: (sectionId: string) => Promise<void>;
  addPinList: (name: string) => Promise<string | null>;

  searchFiles: (query: string) => Promise<WorkspaceFileMatch[]>;
}

let wsInstance: WebSocket | null = null;
let reconnectTimer: number | null = null;
let initialized = false;

function syncTheme(settings: AppSettings) {
  applyOpenChamberTheme({
    themeMode: settings.themeMode,
    lightThemeId: settings.lightThemeId,
    darkThemeId: settings.darkThemeId,
    uiFont: settings.uiFont,
    monoFont: settings.monoFont,
    uiFontWeight: settings.uiFontWeight,
    chatWidth: settings.chatWidth,
    compact: settings.compact,
  });
}

export const useChamberStore = create<ChamberState>((set, get) => ({
  wsConnected: false,
  status: { state: 'disconnected', agyPath: '', stderrTail: [] },
  settings: null,
  sessions: [],
  activeSessionId: null,
  activeWorkspacePath: null,
  draftScope: 'chat',
  draftModeId: null,
  draftModelId: null,
  draftConfigValues: {},
  activeContextPanel: null,
  contextPanelWidth: 360,
  pendingPermissions: [],

  sidebarOpen: true,
  collapsedSections: {},
  showArchived: false,

  workStatusOpen: true,
  workStatusExpanded: {
    task_progress: true,
  },

  commandPaletteOpen: false,
  settingsOpen: false,
  settingsTab: 'appearance',
  sectionModalOpen: false,
  editingSection: null,

  init: () => {
    if (initialized) return;
    initialized = true;

    const connectWs = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsInstance = ws;

      ws.onopen = () => set({ wsConnected: true });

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
            syncTheme(event.settings);
            set((s) => ({
              settings: event.settings,
              workStatusOpen: s.settings === null ? event.settings.workStatusPanelEnabled : s.workStatusOpen,
              activeWorkspacePath:
                s.activeWorkspacePath || event.settings.workspaces[0]?.path || event.settings.defaultCwd,
            }));
          } else if (event.type === 'sessions') {
            set((s) => {
              const nonEmpty = event.sessions.filter(
                (x) => x.busy || x.messages.some((m) => m.role === 'user' || m.blocks.length > 0 || Boolean(m.error))
              );
              const active =
                s.activeSessionId && nonEmpty.some((x) => x.id === s.activeSessionId)
                  ? s.activeSessionId
                  : nonEmpty.find((x) => !x.archived)?.id ?? null;
              return { sessions: nonEmpty, activeSessionId: active };
            });
          } else if (event.type === 'session_updated') {
            set((s) => {
              const isPopulated =
                event.session.busy ||
                event.session.messages.some((m) => m.role === 'user' || m.blocks.length > 0 || Boolean(m.error));
              if (!isPopulated && event.session.id !== s.activeSessionId) {
                return s;
              }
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
                  s.activeSessionId === event.sessionId
                    ? next.find((x) => !x.archived)?.id ?? null
                    : s.activeSessionId,
              };
            });
          } else if (event.type === 'permission_request') {
            set((s) => ({
              pendingPermissions: [
                ...s.pendingPermissions.filter((p) => p.requestId !== event.permission.requestId),
                event.permission,
              ],
            }));
            toast.warning(`等待权限确认：${event.permission.title}`);
          } else if (event.type === 'permission_resolved') {
            set((s) => ({
              pendingPermissions: s.pendingPermissions.filter((p) => p.requestId !== event.requestId),
            }));
          } else if (event.type === 'error') {
            toast.error(event.message);
          }
        } catch {
          // ignore malformed payload
        }
      };
    };

    connectWs();

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      const current = get().settings;
      if (current && current.themeMode === 'system') {
        syncTheme(current);
      }
    });
  },

  setActiveSession: (id) => set({ activeSessionId: id }),

  startNewDraft: (opts) =>
    set((s) => ({
      activeSessionId: null,
      draftScope: opts?.scope || 'chat',
      activeWorkspacePath: opts?.cwd || s.activeWorkspacePath,
    })),

  setActiveWorkspacePath: (cwd) => set({ activeWorkspacePath: cwd }),

  toggleContextPanel: (panel) =>
    set((s) => ({
      activeContextPanel: s.activeContextPanel === panel ? null : panel,
    })),

  closeContextPanel: () => set({ activeContextPanel: null }),

  setContextPanelWidth: (width) =>
    set({ contextPanelWidth: Math.max(260, Math.min(640, Math.round(width))) }),

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSectionCollapsed: (sectionId) =>
    set((s) => ({
      collapsedSections: { ...s.collapsedSections, [sectionId]: !s.collapsedSections[sectionId] },
    })),
  setShowArchived: (show) => set({ showArchived: show }),

  setWorkStatusOpen: (open) => set({ workStatusOpen: open }),
  toggleWorkStatusExpanded: (id, current) =>
    set((s) => ({
      workStatusExpanded: {
        ...s.workStatusExpanded,
        [id]: current !== undefined ? !current : !(s.workStatusExpanded[id] ?? false),
      },
    })),

  toggleWorkStatusSectionHidden: async (id) => {
    const current = get().settings;
    if (!current) return;
    const exists = current.workStatusHiddenSections.includes(id);
    const next = exists
      ? current.workStatusHiddenSections.filter((x) => x !== id)
      : [...current.workStatusHiddenSections, id];
    await get().updateSettings({ workStatusHiddenSections: next });
  },

  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  openSettings: (tab) =>
    set((s) => ({
      settingsOpen: true,
      settingsTab: tab || s.settingsTab,
    })),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setSettingsTab: (tab) => set({ settingsTab: tab }),
  openSectionModal: (section = null) => set({ sectionModalOpen: true, editingSection: section }),
  closeSectionModal: () => set({ sectionModalOpen: false, editingSection: null }),

  connectAcp: async () => {
    const res = await fetch('/api/acp/connect', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || '连接 agy acp 失败');
    } else {
      toast.success('已连接到 Antigravity ACP');
    }
  },

  disconnectAcp: async () => {
    await fetch('/api/acp/disconnect', { method: 'POST' });
    toast.info('已断开 ACP 连接');
  },

  createSession: async (cwd) => {
    const state = get();
    const targetCwd = cwd || state.activeWorkspacePath || state.settings?.defaultCwd;
    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cwd: targetCwd,
        scope: state.draftScope,
        initialPrefs: {
          modeId: state.draftModeId || undefined,
          modelId: state.draftModelId || undefined,
          configValues: state.draftConfigValues,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || '创建会话失败');
      return null;
    }
    const session = data.session as ChatSession;
    set((s) => ({
      activeSessionId: session.id,
      sessions: [session, ...s.sessions.filter((x) => x.id !== session.id)],
    }));
    return session;
  },

  patchSession: async (id, patch) => {
    const res = await fetch(`/api/sessions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error || '更新会话失败');
    }
  },

  deleteSession: async (id) => {
    await fetch(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
    toast.success('已删除会话');
  },

  sendPrompt: async (text, attachments = []) => {
    let sessionId = get().activeSessionId;
    if (!sessionId) {
      const created = await get().createSession();
      if (!created) return;
      sessionId = created.id;
    }
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, attachments }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error || '发送失败');
    }
  },

  cancelPrompt: async () => {
    const sessionId = get().activeSessionId;
    if (!sessionId) return;
    await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/cancel`, { method: 'POST' });
    toast.info('已请求停止生成');
  },

  setMode: async (modeId) => {
    const sessionId = get().activeSessionId;
    if (!sessionId) {
      set({ draftModeId: modeId });
      return;
    }
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modeId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error || '切换模式失败');
    }
  },

  setModel: async (modelId) => {
    const sessionId = get().activeSessionId;
    if (!sessionId) {
      set({ draftModelId: modelId });
      return;
    }
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/model`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error || '切换模型失败');
    }
  },

  setConfigOption: async (configId, value) => {
    const sessionId = get().activeSessionId;
    if (!sessionId) {
      set((s) => ({
        draftConfigValues: { ...s.draftConfigValues, [configId]: value },
      }));
      return;
    }
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ configId, value }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error || '更新配置失败');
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
    const current = get().settings;
    if (current) {
      const optimistic = { ...current, ...patch };
      syncTheme(optimistic);
      set({ settings: optimistic });
    }
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok && data.settings) {
      syncTheme(data.settings);
      set({ settings: data.settings });
    }
  },

  setThemeMode: (mode) => {
    void get().updateSettings({ themeMode: mode });
  },

  addWorkspace: async (dirPath, name, color) => {
    const res = await fetch('/api/workspaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: dirPath, name, color }),
    });
    const data = await res.json();
    if (res.ok && data.workspace) {
      set({ activeWorkspacePath: data.workspace.path, settings: data.settings });
      toast.success(`已添加项目：${data.workspace.name}`);
    } else {
      toast.error(data.error || '添加项目目录失败');
    }
  },

  updateWorkspace: async (id, patch) => {
    const res = await fetch(`/api/workspaces/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok && data.settings) set({ settings: data.settings });
  },

  removeWorkspace: async (id) => {
    const res = await fetch(`/api/workspaces/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok && data.settings) {
      set({ settings: data.settings });
      toast.success('已移除项目目录');
    }
  },

  reorderSidebarSections: async (sections) => {
    await get().updateSettings({ sidebarSections: sections });
  },

  saveCustomSection: async (input) => {
    const current = get().settings;
    if (!current) return;
    const sections = [...current.sidebarSections];
    if (input.id) {
      const idx = sections.findIndex((s) => s.kind === 'custom' && s.id === input.id);
      if (idx >= 0) {
        sections[idx] = { kind: 'custom', id: input.id, ...input };
      }
    } else {
      const newSec: CustomSidebarSection = {
        kind: 'custom',
        id: createSectionId(),
        name: input.name,
        grouping: input.grouping,
        filter: input.filter,
        claims: input.claims,
        hideWhenEmpty: input.hideWhenEmpty,
      };
      const pinnedIdx = sections.findIndex((s) => s.kind === 'builtin' && s.id === 'pinned');
      sections.splice(pinnedIdx >= 0 ? pinnedIdx + 1 : sections.length, 0, newSec);
    }
    await get().updateSettings({ sidebarSections: sections });
    toast.success(input.id ? '已更新自定义分组' : `已创建分组「${input.name}」`);
  },

  deleteCustomSection: async (sectionId) => {
    const current = get().settings;
    if (!current) return;
    await get().updateSettings({
      sidebarSections: current.sidebarSections.filter((s) => !(s.kind === 'custom' && s.id === sectionId)),
    });
    toast.success('已删除自定义分组');
  },

  addPinList: async (name) => {
    const current = get().settings;
    const trimmed = name.trim();
    if (!current || !trimmed) return null;
    const id = createPinListId();
    await get().updateSettings({
      sidebarPinLists: [...current.sidebarPinLists, { id, name: trimmed }],
    });
    return id;
  },

  searchFiles: async (query) => {
    const cwd =
      get().sessions.find((s) => s.id === get().activeSessionId)?.cwd ||
      get().activeWorkspacePath ||
      get().settings?.defaultCwd ||
      '';
    const params = new URLSearchParams({ cwd, q: query });
    const res = await fetch(`/api/files/search?${params.toString()}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.files) ? (data.files as WorkspaceFileMatch[]) : [];
  },
}));
