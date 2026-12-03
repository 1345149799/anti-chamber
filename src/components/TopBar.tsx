import { Activity, Folder, PanelLeft, RefreshCw } from 'lucide-react';
import { useChamberStore } from '../store/useChamberStore';

export function TopBar() {
  const {
    status,
    settings,
    sessions,
    activeSessionId,
    activeWorkspacePath,
    sidebarOpen,
    workStatusOpen,
    setSidebarOpen,
    setWorkStatusOpen,
    connectAcp,
    openSettings,
  } = useChamberStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const displayCwd = activeSession?.cwd || activeWorkspacePath || '';
  const matchedWs = settings?.workspaces.find((w) => w.path.toLowerCase() === displayCwd.toLowerCase());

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
      className="flex h-11 shrink-0 items-center justify-between gap-3 border-b px-2.5 text-xs select-none"
      style={{
        backgroundColor: 'var(--background)',
        borderColor: 'var(--divider)',
      }}
    >
      {/* Left: sidebar toggle + workspace pill + single active session title */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-[var(--interactive-hover)]"
          style={{ color: 'var(--muted-foreground)' }}
          title={sidebarOpen ? '收起侧栏 (Ctrl+B)' : '展开侧栏 (Ctrl+B)'}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {displayCwd && (
          <span
            className="hidden shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] sm:inline-flex"
            style={{
              backgroundColor: 'var(--elevated)',
              borderColor: 'var(--oc-edge-muted)',
              color: 'var(--muted-foreground)',
              maxWidth: '200px',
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

        <div className="flex min-w-0 items-center gap-2">
          {activeSession?.busy && (
            <span
              className="h-2 w-2 shrink-0 animate-pulse rounded-full"
              style={{ backgroundColor: 'var(--primary)' }}
            />
          )}
          <h1
            className="truncate text-[13.5px] font-medium"
            style={{ color: 'var(--foreground)' }}
            title={activeSession?.title || '新对话'}
          >
            {activeSession?.title || '新对话'}
          </h1>
        </div>
      </div>

      {/* Right: ACP status + independent WorkStatus floating-card toggle */}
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
          data-work-status-toggle="true"
          aria-pressed={workStatusOpen}
          onClick={() => setWorkStatusOpen(!workStatusOpen)}
          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-all hover:bg-[var(--interactive-hover)]"
          style={{
            borderColor: workStatusOpen ? 'var(--primary-muted)' : 'var(--oc-edge-muted)',
            backgroundColor: workStatusOpen ? 'var(--user-bubble-bg)' : 'transparent',
            color: workStatusOpen ? 'var(--primary)' : 'var(--muted-foreground)',
          }}
          title={workStatusOpen ? '隐藏工作状态悬浮卡片 (Ctrl+J)' : '显示工作状态悬浮卡片 (Ctrl+J)'}
        >
          <Activity className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">工作状态</span>
        </button>
      </div>
    </header>
  );
}
