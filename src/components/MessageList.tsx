import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { toast } from 'sonner';
import { FRAMER_LAYOUT_TRANSITION, FRAMER_POPUP_TRANSITION } from '../lib/motion/springs';
import { useChamberStore } from '../store/useChamberStore';
import type { ChatMessage, PlanBlock, ToolCallBlock } from '../types';
import { MarkdownRenderer } from './chat/MarkdownRenderer';
import { PermissionCard } from './PermissionCard';
import { ThinkingBlock } from './ThinkingBlock';
import { ToolCallCard } from './ToolCallCard';

function PlanCard({ plan }: { plan: PlanBlock }) {
  return (
    <div
      className="my-2 rounded-[8px] border px-3 py-2 text-xs"
      style={{
        borderColor: 'var(--tool-border)',
        backgroundColor: 'var(--subtle)',
      }}
    >
      <div className="mb-1.5 font-medium" style={{ color: 'var(--muted-foreground)' }}>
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
              <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
            )}
            <span
              style={{
                color: entry.status === 'completed' ? 'var(--muted-foreground)' : 'var(--foreground)',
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

/** OpenChamber-inspired LiveActivityCollapse: folds multiple completed tool steps into a sleek summary row */
function ToolGroup({ tools, streaming }: { tools: ToolCallBlock[]; streaming?: boolean }) {
  const hasDiff = tools.some((t) => Boolean(t.diff));
  const [expanded, setExpanded] = useState(Boolean(streaming || hasDiff || tools.length <= 2));

  useEffect(() => {
    if (streaming) setExpanded(true);
  }, [streaming]);

  if (tools.length === 1) {
    return <ToolCallCard tool={tools[0]} />;
  }

  const completed = tools.filter((t) => t.status === 'completed').length;

  return (
    <div
      className="my-2 overflow-hidden rounded-[8px] border"
      style={{
        borderColor: 'var(--tool-border)',
        backgroundColor: 'var(--subtle)',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[var(--interactive-hover)]"
        style={{ color: 'var(--muted-foreground)' }}
      >
        {expanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
        <Layers className="h-3.5 w-3.5 shrink-0" />
        <span className="font-medium" style={{ color: 'var(--foreground)' }}>
          {streaming ? `正在执行工具 (${completed}/${tools.length})` : `已完成 ${tools.length} 项工具调用`}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={FRAMER_LAYOUT_TRANSITION}
            className="overflow-hidden border-t px-2 py-1"
            style={{ borderColor: 'var(--tool-border)' }}
          >
            {tools.map((tool) => (
              <ToolCallCard key={tool.toolCallId} tool={tool} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MessageItem({ msg, anchorId }: { msg: ChatMessage; anchorId?: string }) {
  const [copied, setCopied] = useState(false);

  const plainText = msg.blocks
    .filter((b) => b.kind === 'text')
    .map((b) => b.text)
    .join('\n\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      toast.success('已复制消息');
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('复制失败');
    }
  };

  if (msg.role === 'user') {
    return (
      <div id={anchorId} className="my-4 scroll-mt-4">
        <div
          className="rounded-[10px] border px-3.5 py-2.5 text-[14px] leading-relaxed"
          style={{
            backgroundColor: 'var(--user-bubble-bg)',
            borderColor: 'var(--oc-edge-muted)',
            color: 'var(--foreground)',
          }}
        >
          {msg.attachments && msg.attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {msg.attachments.map((att) =>
                att.kind === 'image' && att.dataUrl ? (
                  <img
                    key={att.id}
                    src={att.dataUrl}
                    alt={att.name}
                    className="h-16 w-16 rounded-md border object-cover"
                    style={{ borderColor: 'var(--oc-edge)' }}
                  />
                ) : (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: 'var(--background)',
                      borderColor: 'var(--divider)',
                      color: 'var(--fg-secondary)',
                    }}
                  >
                    {att.kind === 'image' ? <ImageIcon className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                    <span>{att.name}</span>
                  </span>
                )
              )}
            </div>
          )}
          <div className="whitespace-pre-wrap">{plainText}</div>
        </div>
      </div>
    );
  }

  // Group contiguous tool_call blocks for sleek OpenChamber LiveActivityCollapse
  const segments: Array<
    | { type: 'single'; block: Exclude<ChatMessage['blocks'][number], ToolCallBlock>; idx: number }
    | { type: 'tools'; tools: ToolCallBlock[]; idx: number }
  > = [];

  msg.blocks.forEach((block, idx) => {
    if (block.kind === 'tool_call') {
      const prev = segments[segments.length - 1];
      if (prev && prev.type === 'tools') {
        prev.tools.push(block);
      } else {
        segments.push({ type: 'tools', tools: [block], idx });
      }
    } else {
      segments.push({ type: 'single', block, idx });
    }
  });

  return (
    <div className="group/msg my-4 space-y-1.5">
      {segments.map((seg) => {
        if (seg.type === 'tools') {
          return <ToolGroup key={`tg_${seg.idx}`} tools={seg.tools} streaming={msg.streaming} />;
        }
        const { block, idx } = seg;
        if (block.kind === 'thought') {
          const isLatest = msg.streaming && idx === msg.blocks.length - 1;
          return <ThinkingBlock key={idx} text={block.text} streaming={isLatest} />;
        }
        if (block.kind === 'plan') {
          return <PlanCard key={idx} plan={block} />;
        }
        return <MarkdownRenderer key={idx} content={block.text} />;
      })}

      {msg.streaming && msg.blocks.length === 0 && (
        <div className="flex items-center gap-2 py-1 text-xs" style={{ color: 'var(--muted-foreground)' }}>
          <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--primary)' }} />
          <span>Antigravity 正在思考与响应…</span>
        </div>
      )}

      {msg.error && (
        <div
          className="mt-2 flex items-start gap-2 rounded-[8px] border px-3 py-2 text-xs"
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

      {/* Subtle OpenChamber footer action strip on completed assistant turn */}
      {!msg.streaming && plainText && (
        <div className="flex items-center gap-2 pt-1 opacity-0 transition-opacity group-hover/msg:opacity-100">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] transition-colors hover:bg-[var(--interactive-hover)]"
            style={{ color: 'var(--muted-foreground)' }}
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? '已复制' : '复制回复'}</span>
          </button>
          {msg.durationMs && (
            <span className="font-mono text-[11px] tabular-nums" style={{ color: 'var(--muted-foreground)' }}>
              {(msg.durationMs / 1000).toFixed(1)}s
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function MessageList() {
  const {
    status,
    settings,
    sessions,
    activeSessionId,
    activeWorkspacePath,
    pendingPermissions,
    resolvePermission,
    sendPrompt,
    connectAcp,
  } = useChamberStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const visibleMessages = useMemo(
    () =>
      (activeSession?.messages || []).filter(
        (m) => m.role !== 'assistant' || m.blocks.length > 0 || m.streaming || Boolean(m.error)
      ),
    [activeSession?.messages]
  );
  const sessionPermissions = pendingPermissions.filter(
    (p) => !activeSession || p.sessionId === activeSession.id
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [awayFromBottom, setAwayFromBottom] = useState(false);

  const userTurns = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.messages
      .filter((m) => m.role === 'user')
      .map((m, idx) => ({
        id: m.id,
        index: idx + 1,
        preview: m.blocks
          .filter((b) => b.kind === 'text')
          .map((b) => b.text)
          .join(' ')
          .slice(0, 60),
      }));
  }, [activeSession]);

  useEffect(() => {
    if (!awayFromBottom) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeSession?.messages, sessionPermissions.length, awayFromBottom]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setAwayFromBottom(distance > 120);
  };

  const matchedWs = settings?.workspaces.find(
    (w) => w.path.toLowerCase() === (activeSession?.cwd || activeWorkspacePath || '').toLowerCase()
  );

  if (!activeSession || visibleMessages.length === 0) {
    return (
      <div className="@container flex min-w-0 flex-1 flex-col items-center justify-center overflow-x-hidden overflow-y-auto px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={FRAMER_POPUP_TRANSITION}
          className="w-full max-w-xl space-y-5"
        >
          <div className="flex items-center gap-3">
            <div
              className="oc-btn-surface flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--sidebar)',
                color: 'var(--primary)',
              }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight" style={{ color: 'var(--foreground)' }}>
                  {matchedWs?.name || 'Anti-Chamber'}
                </h1>
                <span
                  className="rounded-full px-2 py-0.5 font-mono text-[10.5px]"
                  style={{ backgroundColor: 'var(--user-bubble-bg)', color: 'var(--primary)' }}
                >
                  Antigravity ACP
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                OpenChamber 视觉与工作流体系 · 直连本机 <code className="font-mono">agy acp</code>
              </p>
            </div>
          </div>

          {status.state !== 'connected' && (
            <div
              className="oc-panel-edge rounded-[10px] border p-3.5 text-xs space-y-2"
              style={{
                backgroundColor: 'var(--sidebar)',
                borderColor: 'var(--oc-edge)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium" style={{ color: 'var(--foreground)' }}>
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
              <div className="flex items-center gap-1.5" style={{ color: 'var(--muted-foreground)' }}>
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                <span>
                  首次使用请在终端执行 <code className="font-mono">agy acp --login</code> 完成授权。
                </span>
              </div>
            </div>
          )}

          {/* OpenChamber DraftPresetChips */}
          <div className="grid grid-cols-1 gap-2 @md:grid-cols-2">
            {[
              { title: '代码架构总览', prompt: '梳理当前项目的目录结构、核心模块与数据流向' },
              { title: 'Git 变更体检', prompt: '检查当前工作区的 Git 状态与未提交改动，指出潜在风险' },
              { title: '排查报错根因', prompt: '帮我定位最近一个报错的根因并给出最小修复方案' },
              { title: '补充测试与文档', prompt: '分析当前项目缺少的测试与 README 说明并给出改进建议' },
            ].map((chip) => (
              <button
                key={chip.title}
                type="button"
                onClick={() => void sendPrompt(chip.prompt)}
                className="oc-tile rounded-[10px] border px-3.5 py-2.5 text-left transition-colors"
                style={{ borderColor: 'var(--oc-edge-muted)' }}
              >
                <div className="text-[12.5px] font-medium" style={{ color: 'var(--foreground)' }}>
                  {chip.title}
                </div>
                <div className="mt-0.5 line-clamp-1 text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                  {chip.prompt}
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-4 sm:px-6">
        <div className="oc-chat-col py-4">
          {visibleMessages.map((msg) => (
            <MessageItem key={msg.id} msg={msg} anchorId={msg.role === 'user' ? `turn-${msg.id}` : undefined} />
          ))}

          {sessionPermissions.map((perm) => (
            <PermissionCard key={perm.requestId} permission={perm} onResolve={resolvePermission} />
          ))}

          <div ref={bottomRef} className="h-6" />
        </div>
      </div>

      {/* OpenChamber PromptNavigatorRail */}
      {userTurns.length > 1 && (
        <div className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 flex-col items-end gap-1.5 lg:flex">
          {userTurns.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                document.getElementById(`turn-${t.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              title={`#${t.index} ${t.preview}`}
              className="pointer-events-auto h-1 w-3 rounded-full opacity-40 transition-all hover:w-5 hover:opacity-100"
              style={{ backgroundColor: 'var(--primary)' }}
            />
          ))}
        </div>
      )}

      {/* OpenChamber ScrollToBottomButton */}
      <AnimatePresence>
        {awayFromBottom && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={FRAMER_POPUP_TRANSITION}
            onClick={() => {
              setAwayFromBottom(false);
              bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }}
            className="oc-floating absolute bottom-3 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: 'var(--popover)',
              borderColor: 'var(--oc-edge)',
              color: 'var(--foreground)',
            }}
          >
            <ArrowDown className="h-3.5 w-3.5" />
            <span>回到底部</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
