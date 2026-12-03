import { useMemo, useState } from 'react';
import {
  FolderPlus,
  MessageSquare,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
} from 'lucide-react';
import { useChamberStore } from '../store/useChamberStore';
import type { ThemePreference } from '../types';

function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function Sidebar() {
  const {
    status,
    settings,
    sessions,
    activeSessionId,
    activeWorkspacePath,
    setActiveSession,
    setActiveWorkspacePath,
    createSession,
    deleteSession,
    addWorkspace,
    removeWorkspace,
    setSettingsOpen,
    setTheme,
  } = useChamberStore();

  const [query, setQuery] = useState('');
  const [addingWs, setAddingWs] = useState(false);
  const [newWsPath, setNewWsPath] = useState('');

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      if (q && !s.title.toLowerCase().includes(q) && !s.cwd.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sessions, query]);

  const statusDotColor =
    status.state === 'connected'
      ? 'var(--status-success)'
      : status.state === 'starting'
        ? 'var(--status-warning)'
        : status.state === 'error'
          ? 'var(--status-error)'
          : 'var(--fg-muted)';

  const currentTheme: ThemePreference = settings?.theme || 'system';
  const cycleTheme = () => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(currentTheme) + 1) % order.length];
    setTheme(next);
  };

  const handleAddWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsPath.trim()) return;
    await addWorkspace(newWsPath.trim());
    setNewWsPath('');
    setAddingWs(false);
  };

  return (
    <aside
      className="flex h-full w-[264px] shrink-0 flex-col border-r select-none"
      style={{
        backgroundColor: 'var(--sidebar-bg)',
        borderColor: 'var(--divider)',
      }}
    >
      {/* Header */}
      <div
        className="flex h-11 items-center justify-between border-b px-3"
        style={{ borderColor: 'var(--divider)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: statusDotColor }}
            title={`ACP: ${status.state}`}
          />
          <span className="truncate text-[13px] font-semibold tracking-tight" style={{ color: 'var(--fg)' }}>
            Anti-Chamber
          </span>
        </div>
        <button
          type="button"
          onClick={() => void createSession()}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--primary)' }}
          title="新建对话"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>新建</span>
        </button>
      </div>

      {/* Search */}
      <div className="px-2.5 pt-2.5 pb-1.5">
        <div
          className="flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--border)',
          }}
        >
          <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--fg-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索会话或路径…"
            className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--fg-muted)]"
            style={{ color: 'var(--fg)' }}
          />
        </div>
      </div>

      {/* Scrollable Sections */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5 space-y-4">
        {/* Workspaces */}
        <div>
          <div className="mb-1 flex items-center justify-between px-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--fg-muted)' }}>
              项目目录
            </span>
            <button
              type="button"
              onClick={() => setAddingWs((v) => !v)}
              className="rounded p-0.5 transition-colors hover:bg-[var(--hover-bg)]"
              style={{ color: 'var(--fg-muted)' }}
              title="添加项目目录"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          {addingWs && (
            <form onSubmit={handleAddWorkspace} className="mb-2 px-1">
              <input
                type="text"
                value={newWsPath}
                onChange={(e) => setNewWsPath(e.target.value)}
                placeholder="输入本地目录绝对路径，回车添加"
                autoFocus
                className="w-full rounded-md border px-2 py-1 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--primary)',
                  color: 'var(--fg)',
                }}
              />
            </form>
          )}

          <div className="space-y-0.5">
            {(settings?.workspaces || []).map((ws) => {
              const selected = activeWorkspacePath === ws.path;
              return (
                <div
                  key={ws.id}
                  onClick={() => setActiveWorkspacePath(ws.path)}
                  className="group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--active-bg)' : 'transparent',
                    color: selected ? 'var(--fg)' : 'var(--fg-secondary)',
                  }}
                  title={ws.path}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: ws.color }}
                  />
                  <span className="truncate font-medium">{ws.name}</span>
                  {(settings?.workspaces.length || 0) > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void removeWorkspace(ws.id);
                      }}
                      className="ml-auto hidden rounded p-0.5 hover:bg-[var(--hover-bg)] group-hover:block"
                      style={{ color: 'var(--fg-muted)' }}
                      title="移除目录"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sessions */}
        <div>
          <div className="mb-1 flex items-center justify-between px-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--fg-muted)' }}>
              对话 ({filteredSessions.length})
            </span>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="px-2 py-3 text-xs" style={{ color: 'var(--fg-muted)' }}>
              暂无会话，点击右上角「新建」开始
            </div>
          ) : (
            <div className="space-y-0.5">
              {filteredSessions.map((ses) => {
                const active = ses.id === activeSessionId;
                return (
                  <div
                    key={ses.id}
                    onClick={() => setActiveSession(ses.id)}
                    className="group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--user-bubble-bg)' : 'transparent',
                      color: active ? 'var(--fg)' : 'var(--fg-secondary)',
                    }}
                  >
                    {ses.busy ? (
                      <span
                        className="h-2 w-2 shrink-0 animate-pulse rounded-full"
                        style={{ backgroundColor: 'var(--primary)' }}
                      />
                    ) : (
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-65" />
                    )}
                    <span className="min-w-0 flex-1 truncate">{ses.title}</span>
                    <span
                      className="shrink-0 font-mono text-[10.5px] group-hover:hidden"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {formatRelativeTime(ses.updatedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteSession(ses.id);
                      }}
                      className="hidden shrink-0 rounded p-0.5 hover:bg-[var(--hover-bg)] group-hover:block"
                      style={{ color: 'var(--fg-muted)' }}
                      title="删除会话"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Controls */}
      <div
        className="flex items-center justify-between border-t px-2.5 py-2 text-xs"
        style={{ borderColor: 'var(--divider)' }}
      >
        <button
          type="button"
          onClick={cycleTheme}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--fg-muted)' }}
          title="切换主题（跟随系统 / JetBrains 浅色 / OpenChamber 深色）"
        >
          {currentTheme === 'dark' ? (
            <Moon className="h-3.5 w-3.5" />
          ) : currentTheme === 'light' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Monitor className="h-3.5 w-3.5" />
          )}
          <span>
            {currentTheme === 'dark' ? '深色' : currentTheme === 'light' ? '浅色' : '自动'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--fg-muted)' }}
          title="设置与 ACP 状态"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>设置</span>
        </button>
      </div>
    </aside>
  );
}
