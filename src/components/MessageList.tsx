import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AlertCircle, CheckSquare, Circle, Loader2, Sparkles, Terminal } from 'lucide-react';
import { useChamberStore } from '../store/useChamberStore';
import type { ChatMessage, PlanBlock } from '../types';
import { PermissionCard } from './PermissionCard';
import { ThinkingBlock } from './ThinkingBlock';
import { ToolCallCard } from './ToolCallCard';

function PlanCard({ plan }: { plan: PlanBlock }) {
  return (
    <div
      className="my-2 rounded-lg border px-3 py-2 text-xs"
      style={{
        borderColor: 'var(--tool-border)',
        backgroundColor: 'var(--subtle-bg)',
      }}
    >
      <div className="mb-1.5 font-medium" style={{ color: 'var(--fg-muted)' }}>
        执行计划
      </div>
      <ul className="space-y-1">
        {plan.entries.map((entry, idx) => (
          <li key={idx} className="flex items-start gap-2">
            {entry.status === 'completed' ? (
              <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--status-success)' }} />
            ) : entry.status === 'in_progress' ? (
              <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" style={{ color: 'var(--primary)' }} />
            ) : (
              <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--fg-muted)' }} />
            )}
            <span
              style={{
                color: entry.status === 'completed' ? 'var(--fg-muted)' : 'var(--fg)',
                textDecoration: entry.status === 'completed' ? 'line-through' : 'none',
              }}
            >
              {entry.content}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MessageItem({ msg }: { msg: ChatMessage }) {
  if (msg.role === 'user') {
    const text = msg.blocks
      .filter((b) => b.kind === 'text')
      .map((b) => b.text)
      .join('\n');

    return (
      <div className="my-4">
        <div
          className="rounded-[10px] border px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap"
          style={{
            backgroundColor: 'var(--user-bubble-bg)',
            borderColor: 'var(--user-bubble-border)',
            color: 'var(--fg)',
          }}
        >
          {text}
        </div>
      </div>
    );
  }

  return (
    <div className="my-4 space-y-1.5">
      {msg.blocks.map((block, idx) => {
        if (block.kind === 'thought') {
          const isLatest = msg.streaming && idx === msg.blocks.length - 1;
          return <ThinkingBlock key={idx} text={block.text} streaming={isLatest} />;
        }
        if (block.kind === 'tool_call') {
          return <ToolCallCard key={block.toolCallId} tool={block} />;
        }
        if (block.kind === 'plan') {
          return <PlanCard key={idx} plan={block} />;
        }
        return (
          <div key={idx} className="oc-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{block.text}</ReactMarkdown>
          </div>
        );
      })}

      {msg.streaming && msg.blocks.length === 0 && (
        <div className="flex items-center gap-2 py-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
          <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--primary)' }} />
          <span>Antigravity 正在响应…</span>
        </div>
      )}

      {msg.error && (
        <div
          className="mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs"
          style={{
            backgroundColor: 'var(--status-error-bg)',
            borderColor: 'var(--status-error)',
            color: 'var(--status-error)',
          }}
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-pre-wrap">{msg.error}</span>
        </div>
      )}
    </div>
  );
}

export function MessageList() {
  const {
    status,
    sessions,
    activeSessionId,
    pendingPermissions,
    resolvePermission,
    sendPrompt,
    connectAcp,
  } = useChamberStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const sessionPermissions = pendingPermissions.filter(
    (p) => !activeSession || p.sessionId === activeSession.id
  );
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeSession?.messages, sessionPermissions.length]);

  if (!activeSession || activeSession.messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-10">
        <div className="w-full max-w-xl space-y-5">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: 'var(--elevated-bg)',
                borderColor: 'var(--divider)',
                color: 'var(--primary)',
              }}
            >
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight" style={{ color: 'var(--fg)' }}>
                Anti-Chamber
              </h1>
              <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                OpenChamber 风格的 Antigravity ACP 原生前端
              </p>
            </div>
          </div>

          {status.state !== 'connected' && (
            <div
              className="rounded-lg border p-3.5 text-xs space-y-2"
              style={{
                backgroundColor: 'var(--elevated-bg)',
                borderColor: 'var(--divider)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium" style={{ color: 'var(--fg)' }}>
                  尚未连接到 <code className="font-mono">agy acp</code>
                </span>
                <button
                  type="button"
                  onClick={() => void connectAcp()}
                  className="rounded-md px-2.5 py-1 font-medium text-white"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  重试连接
                </button>
              </div>
              {status.error && (
                <div className="font-mono text-[11px]" style={{ color: 'var(--status-error)' }}>
                  {status.error}
                </div>
              )}
              <div className="flex items-center gap-1.5" style={{ color: 'var(--fg-muted)' }}>
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                <span>
                  首次使用请先在终端运行 <code className="font-mono">agy acp --login</code> 完成 Google 账号登录。
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              '梳理当前项目的目录结构与核心模块',
              '检查当前 Git 状态并总结未提交的改动',
              '帮我定位并解释最近一个报错的根因',
              '为当前目录编写或完善 README 说明',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendPrompt(prompt)}
                className="rounded-lg border px-3 py-2.5 text-left text-xs transition-colors hover:bg-[var(--hover-bg)]"
                style={{
                  borderColor: 'var(--divider)',
                  backgroundColor: 'var(--sidebar-bg)',
                  color: 'var(--fg-secondary)',
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6">
      <div className="mx-auto max-w-[820px] py-4">
        {activeSession.messages.map((msg) => (
          <MessageItem key={msg.id} msg={msg} />
        ))}

        {sessionPermissions.map((perm) => (
          <PermissionCard key={perm.requestId} permission={perm} onResolve={resolvePermission} />
        ))}

        <div ref={bottomRef} className="h-4" />
      </div>
    </div>
  );
}
