// Ported & adapted from btriapitsyn/openchamber (MIT License) — packages/ui/src/lib/sidebarSections.ts

import type {
  BuiltinSidebarSectionId,
  ChatSession,
  CustomSidebarSection,
  PendingPermission,
  SidebarSectionEntry,
  SidebarSectionFilter,
  WorkspaceEntry,
} from '../types';

export const BUILTIN_SIDEBAR_SECTION_IDS: readonly BuiltinSidebarSectionId[] = [
  'pages',
  'chats',
  'pinned',
  'work',
  'projects',
];

export const DEFAULT_SIDEBAR_SECTIONS: SidebarSectionEntry[] = BUILTIN_SIDEBAR_SECTION_IDS.map((id) => ({
  kind: 'builtin',
  id,
}));

export const EMPTY_SIDEBAR_FILTER: SidebarSectionFilter = {
  states: [],
  pins: [],
  projectIds: [],
  activity: 'any',
  text: [],
};

export const BUILTIN_SECTION_LABELS: Record<BuiltinSidebarSectionId, string> = {
  pages: '页面',
  chats: '对话',
  pinned: '已置顶',
  work: '进行中',
  projects: '项目',
};

export function createSectionId(): string {
  return `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createPinListId(): string {
  return `pin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function matchesCustomSection(
  session: ChatSession,
  section: CustomSidebarSection,
  workspaces: WorkspaceEntry[],
  pendingPermissions: PendingPermission[]
): boolean {
  if (session.archived) return false;
  const f = section.filter;

  if (f.pins.length > 0) {
    const sPins = session.pinListIds || [];
    const hasPinnedDefault = f.pins.includes('pinned') && Boolean(session.pinned);
    const hasCustomPin = f.pins.some((pid) => sPins.includes(pid));
    if (!hasPinnedDefault && !hasCustomPin) return false;
  }

  if (f.states.length > 0) {
    const needsAnswer = pendingPermissions.some((p) => p.sessionId === session.id);
    const matchesState = f.states.some((st) => {
      if (st === 'running') return session.busy;
      if (st === 'needs-answer') return needsAnswer;
      return false;
    });
    if (!matchesState) return false;
  }

  if (f.projectIds.length > 0) {
    const matchingPaths = workspaces
      .filter((w) => f.projectIds.includes(w.id))
      .map((w) => w.path.toLowerCase());
    if (!matchingPaths.includes(session.cwd.toLowerCase())) return false;
  }

  if (f.activity === 'today') {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    if (session.updatedAt < start.getTime()) return false;
  } else if (f.activity === 'week') {
    if (session.updatedAt < Date.now() - 7 * DAY_MS) return false;
  }

  if (f.text.length > 0) {
    const hay = `${session.title} ${session.cwd}`.toLowerCase();
    const ok = f.text.some((phrase) => phrase.trim() && hay.includes(phrase.trim().toLowerCase()));
    if (!ok) return false;
  }

  return true;
}
