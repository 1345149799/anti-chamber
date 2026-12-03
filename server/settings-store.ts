import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AppSettings, ChatSession } from '../src/types.js';
import { DEFAULT_SIDEBAR_SECTIONS } from '../src/lib/sidebarSections.js';

const CONFIG_DIR = path.join(os.homedir(), '.config', 'anti-chamber');
const SETTINGS_FILE = path.join(CONFIG_DIR, 'settings.json');
const SESSIONS_FILE = path.join(CONFIG_DIR, 'sessions.json');

export const WORKSPACE_COLORS = ['#195ce3', '#12a594', '#8e4ec6', '#30a46c', '#da7c47', '#d6a312'];

export function detectAgyBinary(): string {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(os.homedir(), '.gemini', 'bin', 'agy.exe'),
          path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Antigravity', 'bin', 'agy.exe'),
          'agy.exe',
          'agy',
        ]
      : [
          path.join(os.homedir(), '.gemini', 'bin', 'agy'),
          '/usr/local/bin/agy',
          'agy',
        ];

  for (const candidate of candidates) {
    if (path.isAbsolute(candidate) && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[candidates.length - 1];
}

function ensureDir() {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
}

export function loadSettings(): AppSettings {
  ensureDir();
  const defaultCwd = process.cwd();
  const defaults: AppSettings = {
    agyPath: detectAgyBinary(),
    defaultCwd,
    themeMode: 'system',
    lightThemeId: 'jetbrains-light',
    darkThemeId: 'openchamber-dark',
    uiFont: 'noto-sans',
    monoFont: 'Maple Mono NF CN',
    uiFontWeight: 'balanced',
    chatWidth: 'normal',
    compact: true,
    sidebarWidth: 272,
    workStatusPanelEnabled: true,
    workStatusHiddenSections: ['mcp'],
    sidebarSections: [...DEFAULT_SIDEBAR_SECTIONS],
    sidebarPinLists: [],
    hiddenSidebarSections: [],
    workspaces: [
      {
        id: 'ws_default',
        name: path.basename(defaultCwd) || defaultCwd,
        path: defaultCwd,
        color: WORKSPACE_COLORS[0],
        addedAt: Date.now(),
        sidebarCollapsed: false,
      },
    ],
  };

  if (!fs.existsSync(SETTINGS_FILE)) {
    saveSettings(defaults);
    return defaults;
  }

  try {
    const raw = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) as Partial<AppSettings> & {
      theme?: AppSettings['themeMode'];
    };
    return {
      ...defaults,
      ...raw,
      themeMode: raw.themeMode || raw.theme || defaults.themeMode,
      agyPath: raw.agyPath?.trim() || defaults.agyPath,
      sidebarWidth:
        typeof raw.sidebarWidth === 'number'
          ? Math.max(220, Math.min(400, Math.round(raw.sidebarWidth)))
          : defaults.sidebarWidth,
      sidebarSections:
        Array.isArray(raw.sidebarSections) && raw.sidebarSections.length > 0
          ? raw.sidebarSections
          : defaults.sidebarSections,
      sidebarPinLists: Array.isArray(raw.sidebarPinLists) ? raw.sidebarPinLists : defaults.sidebarPinLists,
      hiddenSidebarSections: Array.isArray(raw.hiddenSidebarSections)
        ? raw.hiddenSidebarSections
        : defaults.hiddenSidebarSections,
      workStatusHiddenSections: Array.isArray(raw.workStatusHiddenSections)
        ? raw.workStatusHiddenSections
        : defaults.workStatusHiddenSections,
      workspaces:
        Array.isArray(raw.workspaces) && raw.workspaces.length > 0 ? raw.workspaces : defaults.workspaces,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: AppSettings): AppSettings {
  ensureDir();
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
  return settings;
}

export function pickWorkspaceColor(index: number): string {
  return WORKSPACE_COLORS[index % WORKSPACE_COLORS.length];
}

export function loadPersistedSessions(): ChatSession[] {
  ensureDir();
  if (!fs.existsSync(SESSIONS_FILE)) {
    return [];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((s: ChatSession) => ({
        ...s,
        busy: false,
        messages: (s.messages || []).filter(
          (m) => !(m.role === 'assistant' && m.blocks.length === 0 && !m.error)
        ),
      }))
      .filter((s: ChatSession) => s.messages.length > 0);
  } catch {
    return [];
  }
}

export function savePersistedSessions(sessions: ChatSession[]): void {
  ensureDir();
  const trimmed = sessions
    .filter((s) => s.messages.some((m) => m.role === 'user' || m.blocks.length > 0 || Boolean(m.error)))
    .slice(0, 100)
    .map((s) => ({
      ...s,
      busy: false,
      messages: s.messages.map((m) => ({
        ...m,
        streaming: false,
        attachments: m.attachments?.map((a) =>
          a.kind === 'image' && a.dataUrl && a.dataUrl.length > 200_000
            ? { ...a, dataUrl: undefined }
            : a
        ),
      })),
    }));
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(trimmed, null, 2), 'utf8');
}
