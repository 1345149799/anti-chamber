import { motion } from 'framer-motion';
import {
  Activity,
  Folder,
  FolderTree,
  GitBranch,
  GitCompareArrows,
  Globe,
  MessageSquare,
  PanelLeft,
  PanelRight,
  RefreshCw,
  Terminal,
  X,
} from 'lucide-react';
import { FRAMER_LAYOUT_TRANSITION } from '../lib/motion/springs';
import { useChamberStore } from '../store/useChamberStore';
import type { WorkspaceSurfaceTab } from '../types';

const SURFACE_TABS: Array<{
  id: WorkspaceSurfaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  placeholder?: boolean;
}> = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'files', label: 'Files', icon: FolderTree, placeholder: true },
  { id: 'diff', label: 'Diff', icon: GitCompareArrows, placeholder: true },
  { id: 'terminal', label: 'Terminal', icon: Terminal, placeholder: true },
  { id: 'worktrees', label: 'Worktrees', icon: GitBranch, placeholder: true },
  { id: 'browser', label: 'Browser', icon: Globe, placeholder: true },
];

export function TopBar() {
  const {
    status,
    settings,
    sessions,
    activeSessionId,
    openTabIds,
    activeWorkspacePath,
    activeSurfaceTab,
    sidebarOpen,
    workStatusOpen,
    setSidebarOpen,
    setWorkStatusOpen,
    setActiveSession,
    closeSessionTab,
    setActiveSurfaceTab,
    connectAcp,
    openSettings,
  } = useChamberStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const displayCwd = activeSession?.cwd || activeWorkspacePath || '';
  const matchedWs = settings?.workspaces.find((w) => w.path.toLowerCase() === displayCwd.toLowerCase());

  const openTabs = openTabIds
    .map((id) => sessions.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const stateColor =
    status.state === 'connected'
      ? 'var(--status-success)'
      : status.state === 'starting'
        ? 'var(--status-warning)'
        : 'var(--status-error)';

  const stateText =
    status.state === 'connected'
      ? `ACP v${status.agentInfo?.version || '1'}`
      : status.state === 'starting'
        ? '连接中…'
        : '未连接';

  return (
    <header
      className="flex h-11 shrink-0 items-center justify-between gap-2 border-b px-2.5 text-xs select-none"
      style={{
        backgroundColor: 'var(--background)',
        borderColor: 'var(--divider)',
      }}
    >
      {/* Left: sidebar toggle + workspace pill + session tabs strip */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-[var(--interactive-hover)]"
          style={{ color: 'var(--muted-foreground)' }}
          title={sidebarOpen ? '收起侧栏' : '展开侧栏'}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {displayCwd && (
          <span
            className="hidden shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] xl:inline-flex"
            style={{
              backgroundColor: 'var(--elevated)',
              borderColor: 'var(--oc-edge-muted)',
              color: 'var(--muted-foreground)',
              maxWidth: '210px',
            }}
            title={displayCwd}
          >
            {matchedWs ? (
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: matchedWs.color }} />
            ) : (
              <Folder className="h-3 w-3 shrink-0" />
            )}
            <span className="truncate">{matchedWs?.name || displayCwd}</span>
          </span>
        )}

        {/* SessionTabsStrip */}
        <div className="oc-hide-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {openTabs.length > 0 ? (
            openTabs.map((tab) => {
              const isActive = tab.id === activeSessionId && activeSurfaceTab === 'chat';
              return (
                <div
                  key={tab.id}
                  onClick={() => setActiveSession(tab.id)}
                  className="group flex max-w-[170px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[12px] transition-colors"
                  style={{
                    backgroundColor: isActive ? 'var(--elevated)' : 'transparent',
                    color: isActive ? 'var(--foreground)' : 'var(--muted-foreground)',
                    border: isActive ? '1px solid var(--oc-edge-muted)' : '1px solid transparent',
                  }}
                >
                  {tab.busy && (
                    <span
                      className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full"
                      style={{ backgroundColor: 'var(--primary)' }}
                    />
                  )}
                  <span className="truncate">{tab.title}</span>
                  {openTabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeSessionTab(tab.id);
                      }}
                      className="shrink-0 rounded p-0.5 opacity-0 transition-opacity hover:bg-[var(--interactive-active)] group-hover:opacity-100"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <span className="truncate px-1 text-[13px] font-medium" style={{ color: 'var(--foreground)' }}>
              {activeSession?.title || '新对话'}
            </span>
          )}
        </div>
      </div>

      {/* Center: OpenChamber Workspace Surface Switcher */}
      <nav
        aria-label="工作区视图"
        className="hidden items-center gap-0.5 rounded-lg border p-0.5 md:flex"
        style={{
          backgroundColor: 'var(--sidebar)',
          borderColor: 'var(--oc-edge-muted)',
        }}
      >
        {SURFACE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSurfaceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSurfaceTab(tab.id)}
              className="relative flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors"
              style={{
                color: isActive ? 'var(--foreground)' : 'var(--muted-foreground)',
              }}
              title={tab.placeholder ? `${tab.label}（外观占位）` : tab.label}
            >
              {isActive && (
                <motion.span
                  layoutId="oc-surface-pill"
                  transition={FRAMER_LAYOUT_TRANSITION}
                  className="oc-btn-surface absolute inset-0 rounded-md"
                  style={{ backgroundColor: 'var(--background)' }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{tab.label}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Right: ACP status + WorkStatus toggle */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => (status.state === 'connected' ? openSettings('acp') : void connectAcp())}
          className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px] transition-colors hover:bg-[var(--interactive-hover)]"
          style={{
            borderColor: 'var(--oc-edge-muted)',
            color: 'var(--fg-secondary)',
          }}
          title={status.error || `ACP 状态：${status.state}`}
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stateColor }} />
          <span className="font-mono text-[11px]">{stateText}</span>
          {status.state !== 'connected' && <RefreshCw className="h-3 w-3 opacity-75" />}
        </button>

        <button
          type="button"
          onClick={() => setWorkStatusOpen(!workStatusOpen)}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11.5px] transition-colors hover:bg-[var(--interactive-hover)]"
          style={{
            borderColor: workStatusOpen ? 'var(--primary-muted)' : 'var(--oc-edge-muted)',
            backgroundColor: workStatusOpen ? 'var(--user-bubble-bg)' : 'transparent',
            color: workStatusOpen ? 'var(--primary)' : 'var(--muted-foreground)',
          }}
          title={workStatusOpen ? '收起右侧工作状态面板' : '展开右侧工作状态面板'}
        >
          <Activity className="h-3.5 w-3.5" />
          <PanelRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
