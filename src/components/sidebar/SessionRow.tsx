import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useChamberStore } from '../../store/useChamberStore';
import type { ChatSession } from '../../types';

function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

interface SessionRowProps {
  session: ChatSession;
  compact?: boolean;
}

export function SessionRow({ session, compact }: SessionRowProps) {
  const {
    activeSessionId,
    pendingPermissions,
    setActiveSession,
    patchSession,
    deleteSession,
  } = useChamberStore();

  const [renaming, setRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(session.title);

  const active = session.id === activeSessionId;
  const needsPermission = pendingPermissions.some((p) => p.sessionId === session.id);

  const commitRename = async () => {
    const trimmed = draftTitle.trim();
    setRenaming(false);
    if (trimmed && trimmed !== session.title) {
      await patchSession(session.id, { title: trimmed });
    }
  };

  return (
    <div
      onClick={() => !renaming && setActiveSession(session.id)}
      className={`group relative flex cursor-pointer items-center gap-2 rounded-md px-2 transition-colors ${
        compact ? 'py-1' : 'py-1.5'
      }`}
      style={{
        backgroundColor: active ? 'var(--user-bubble-bg)' : 'transparent',
        color: active ? 'var(--foreground)' : undefined,
      }}
      onMouseEnter={(e) => {
        if (!active) e.currentTarget.style.backgroundColor = 'var(--interactive-hover)';
      }}
      onMouseLeave={(e) => {
        if (!active) e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      {/* Leading state icon */}
      {needsPermission ? (
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--status-warning)' }} />
      ) : session.busy ? (
        <span className="relative flex h-3.5 w-3.5 shrink-0 items-center justify-center">
          <span
            className="h-2 w-2 animate-ping rounded-full opacity-55"
            style={{ backgroundColor: 'var(--primary)' }}
          />
          <span
            className="absolute h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--primary)' }}
          />
        </span>
      ) : (
        <MessageSquare
          className="h-3.5 w-3.5 shrink-0"
          style={{ color: active ? 'var(--primary)' : 'var(--muted-foreground)', opacity: active ? 0.95 : 0.65 }}
        />
      )}

      {/* Title or inline rename */}
      {renaming ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void commitRename();
          }}
          onClick={(e) => e.stopPropagation()}
          className="flex min-w-0 flex-1 items-center gap-1"
        >
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onBlur={() => void commitRename()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setRenaming(false);
                setDraftTitle(session.title);
              }
            }}
            autoFocus
            className="w-full rounded border px-1.5 py-0.5 text-[12.5px] outline-none"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--primary)',
              color: 'var(--foreground)',
            }}
          />
          <button
            type="submit"
            className="rounded p-0.5 hover:bg-[var(--interactive-hover)]"
            style={{ color: 'var(--status-success)' }}
          >
            <Check className="h-3 w-3" />
          </button>
        </form>
      ) : (
        <span
          className={`min-w-0 flex-1 truncate text-[13px] ${active ? 'font-medium' : 'oc-title-rest'}`}
          title={session.title}
        >
          {session.title}
        </span>
      )}

      {/* Timestamp at rest */}
      {!renaming && (
        <span
          className="shrink-0 font-mono text-[11px] tabular-nums group-hover:hidden"
          style={{ color: 'var(--muted-foreground)' }}
        >
          {formatRelativeTime(session.updatedAt)}
        </span>
      )}

      {/* Hover action bar */}
      {!renaming && (
        <div
          className="hidden shrink-0 items-center gap-0.5 group-hover:flex"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => void patchSession(session.id, { pinned: !session.pinned })}
            className="rounded p-0.5 transition-colors hover:bg-[var(--interactive-active)]"
            style={{ color: session.pinned ? 'var(--primary)' : 'var(--muted-foreground)' }}
            title={session.pinned ? '取消置顶' : '置顶会话'}
          >
            {session.pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftTitle(session.title);
              setRenaming(true);
            }}
            className="rounded p-0.5 transition-colors hover:bg-[var(--interactive-active)]"
            style={{ color: 'var(--muted-foreground)' }}
            title="重命名"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => void patchSession(session.id, { archived: !session.archived })}
            className="rounded p-0.5 transition-colors hover:bg-[var(--interactive-active)]"
            style={{ color: 'var(--muted-foreground)' }}
            title={session.archived ? '取消归档' : '归档'}
          >
            {session.archived ? <ArchiveRestore className="h-3 w-3" /> : <Archive className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={() => void deleteSession(session.id)}
            className="rounded p-0.5 transition-colors hover:bg-[var(--interactive-active)]"
            style={{ color: 'var(--status-error)' }}
            title="删除"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
