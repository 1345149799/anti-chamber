import { Folder, PanelLeft, RefreshCw } from 'lucide-react';
import { useChamberStore } from '../store/useChamberStore';

export function TopBar() {
  const {
    status,
    sessions,
    activeSessionId,
    activeWorkspacePath,
    sidebarOpen,
    setSidebarOpen,
    connectAcp,
    setSettingsOpen,
  } = useChamberStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const displayCwd = activeSession?.cwd || activeWorkspacePath || '';

  const stateLabel =
    status.state === 'connected'
      ? `ACP 已连接${status.agentInfo?.version ? ` · v${status.agentInfo.version}` : ''}`
      : status.state === 'starting'
        ? '正在启动 agy acp…'
        : status.state === 'error'
          ? 'ACP 连接异常'
          : 'ACP 未连接';

  const stateColor =
    status.state === 'connected'
      ? 'var(--status-success)'
      : status.state === 'starting'
        ? 'var(--status-warning)'
        : 'var(--status-error)';

  return (
    <header
      className="flex h-11 shrink-0 items-center justify-between border-b px-3 text-xs"
      style={{
        backgroundColor: 'var(--bg)',
        borderColor: 'var(--divider)',
      }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-md p-1.5 transition-colors hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--fg-muted)' }}
          title={sidebarOpen ? '收起侧边栏' : '展开侧边栏'}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <span className="truncate text-[13px] font-medium" style={{ color: 'var(--fg)' }}>
          {activeSession?.title || 'Anti-Chamber'}
        </span>

        {displayCwd && (
          <span
            className="hidden items-center gap-1 truncate rounded-md border px-2 py-0.5 font-mono text-[11px] sm:inline-flex"
            style={{
              backgroundColor: 'var(--elevated-bg)',
              borderColor: 'var(--divider)',
              color: 'var(--fg-muted)',
              maxWidth: '320px',
            }}
            title={displayCwd}
          >
            <Folder className="h-3 w-3 shrink-0" />
            <span className="truncate">{displayCwd}</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => (status.state === 'connected' ? setSettingsOpen(true) : void connectAcp())}
          className="flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px] transition-colors hover:bg-[var(--hover-bg)]"
          style={{
            borderColor: 'var(--divider)',
            color: 'var(--fg-secondary)',
          }}
          title={status.error || stateLabel}
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stateColor }} />
          <span>{stateLabel}</span>
          {status.state !== 'connected' && <RefreshCw className="h-3 w-3 opacity-70" />}
        </button>
      </div>
    </header>
  );
}
