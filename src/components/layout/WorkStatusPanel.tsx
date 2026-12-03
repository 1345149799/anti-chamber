// Ported from btriapitsyn/openchamber (MIT License) — WorkStatusPanel.tsx (auto-sizing floating card)

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FileCode2,
  FileEdit,
  Gauge,
  ListTodo,
  Loader2,
  Plug,
  ShieldAlert,
  SlidersHorizontal,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  FRAMER_EXIT_TRANSITION,
  FRAMER_LAYOUT_TRANSITION,
  FRAMER_POPUP_TRANSITION,
} from '../../lib/motion/springs';
import { useChamberStore } from '../../store/useChamberStore';
import type { PlanBlock, ToolCallBlock, WorkStatusSectionId } from '../../types';

const ALL_WORK_SECTIONS: Array<{ id: WorkStatusSectionId; label: string }> = [
  { id: 'status', label: '工作状态' },
  { id: 'tasks', label: '执行计划' },
  { id: 'activity', label: '工具活动' },
  { id: 'files', label: '涉及文件' },
  { id: 'subagents', label: '子智能体（占位）' },
  { id: 'mcp', label: 'MCP 服务（占位）' },
];

function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return '—';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function fileBasename(p: string): string {
  const parts = p.replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] || p;
}

interface CollapsibleSectionProps {
  id: WorkStatusSectionId;
  title: string;
  icon: React.ReactNode;
  summary?: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

function WorkStatusSection({
  title,
  icon,
  summary,
  expanded,
  onToggle,
  children,
}: CollapsibleSectionProps) {
  return (
    <section className="flex flex-col [&:not(:first-child)]:mt-3.5">
      <button
        type="button"
        onClick={onToggle}
        className="group/wssec mb-0.5 flex h-6 w-full items-center gap-2 rounded-md px-1 text-left transition-colors hover:bg-[var(--interactive-hover)]"
      >
        <span className="relative inline-flex h-[13px] w-[13px] shrink-0 items-center justify-center">
          <span
            className={`inline-flex transition-opacity ${
              expanded ? 'opacity-0' : 'group-hover/wssec:opacity-0'
            }`}
            style={{ color: 'var(--muted-foreground)' }}
          >
            {icon}
          </span>
          <span
            className={`absolute inset-0 flex items-center justify-center transition-opacity ${
              expanded ? 'opacity-100' : 'opacity-0 group-hover/wssec:opacity-100'
            }`}
            style={{ color: 'var(--muted-foreground)' }}
          >
            {expanded ? <ChevronDown className="h-[13px] w-[13px]" /> : <ChevronRight className="h-[13px] w-[13px]" />}
          </span>
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium" style={{ color: 'var(--foreground)' }}>
          {title}
        </span>
        {summary && (
          <span
            className="max-w-[55%] truncate font-mono text-[12px] tabular-nums"
            style={{ color: 'var(--muted-foreground)' }}
          >
            {summary}
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={FRAMER_LAYOUT_TRANSITION}
            className="overflow-hidden"
          >
            <div className="space-y-0.5 pt-0.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function WorkRow({
  icon,
  label,
  value,
  detail,
  muted,
}: {
  icon?: React.ReactNode;
  label: string;
  value?: React.ReactNode;
  detail?: string;
  muted?: boolean;
}) {
  return (
    <div
      className={`flex w-full items-center gap-2 rounded-md px-1 text-[13px] ${
        detail ? 'items-start py-1' : 'h-[26px]'
      }`}
      style={{ color: muted ? 'var(--muted-foreground)' : 'var(--fg-secondary)' }}
    >
      {icon && <span className="mt-0.5 flex shrink-0 items-center">{icon}</span>}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate" title={label}>
            {label}
          </span>
          {value !== undefined && (
            <span className="shrink-0 font-mono text-[12px] tabular-nums" style={{ color: 'var(--foreground)' }}>
              {value}
            </span>
          )}
        </div>
        {detail && (
          <div className="truncate font-mono text-[11px]" style={{ color: 'var(--muted-foreground)' }} title={detail}>
            {detail}
          </div>
        )}
      </div>
    </div>
  );
}

export function WorkStatusPanel() {
  const {
    status,
    settings,
    sessions,
    activeSessionId,
    draftModeId,
    draftModelId,
    draftConfigValues,
    pendingPermissions,
    workStatusOpen,
    workStatusExpanded,
    setWorkStatusOpen,
    toggleWorkStatusExpanded,
    toggleWorkStatusSectionHidden,
  } = useChamberStore();

  const [configOpen, setConfigOpen] = useState(false);

  const session = sessions.find((s) => s.id === activeSessionId) || null;
  const hiddenSet = useMemo(
    () => new Set(settings?.workStatusHiddenSections || []),
    [settings?.workStatusHiddenSections]
  );

  const { latestPlan, recentTools, userTurns, needsPermission } = useMemo(() => {
    if (!session) {
      return {
        latestPlan: null as PlanBlock | null,
        recentTools: [] as ToolCallBlock[],
        userTurns: 0,
        needsPermission: false,
      };
    }
    let plan: PlanBlock | null = null;
    const tools: ToolCallBlock[] = [];
    let turns = 0;

    for (const msg of session.messages) {
      if (msg.role === 'user') turns += 1;
      for (const b of msg.blocks) {
        if (b.kind === 'plan') plan = b;
        if (b.kind === 'tool_call') tools.push(b);
      }
    }
    return {
      latestPlan: plan,
      recentTools: tools.slice(-8).reverse(),
      userTurns: turns,
      needsPermission: pendingPermissions.some((p) => p.sessionId === session.id),
    };
  }, [session, pendingPermissions]);

  const planDone = latestPlan ? latestPlan.entries.filter((e) => e.status === 'completed').length : 0;
  const planTotal = latestPlan ? latestPlan.entries.length : 0;

  return (
    <AnimatePresence initial={false}>
      {workStatusOpen && (
        <motion.aside
          aria-label="工作状态悬浮卡片"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 276, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={FRAMER_LAYOUT_TRANSITION}
          className="flex shrink-0 self-start overflow-hidden py-2.5 pr-2.5 pl-1 select-none"
          style={{ maxHeight: '100%' }}
        >
          <div
            className="oc-floating relative flex max-h-[calc(100vh-4.5rem)] w-[264px] shrink-0 flex-col overflow-hidden rounded-[12px] border backdrop-blur-md"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--popover) 94%, transparent)',
              borderColor: 'var(--oc-edge)',
            }}
          >
          {/* Floating card top-right controls: section visibility gear + close button */}
          <div className="absolute top-2 right-2 z-20 flex items-center gap-0.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setConfigOpen((v) => !v)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[var(--interactive-hover)]"
                style={{ color: configOpen ? 'var(--primary)' : 'var(--muted-foreground)' }}
                title="配置工作状态区块显隐"
              >
                <SlidersHorizontal className="h-[13px] w-[13px]" />
              </button>

              <AnimatePresence>
                {configOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: -2 }}
                    transition={FRAMER_POPUP_TRANSITION}
                    className="oc-floating absolute top-7 right-0 z-30 w-48 rounded-lg border p-2 text-xs"
                    style={{
                      backgroundColor: 'var(--popover)',
                      borderColor: 'var(--oc-edge)',
                    }}
                  >
                    <div
                      className="mb-1.5 px-1 text-[11px] font-medium"
                      style={{ color: 'var(--muted-foreground)' }}
                    >
                      显示状态区块
                    </div>
                    {ALL_WORK_SECTIONS.map((sec) => {
                      const visible = !hiddenSet.has(sec.id);
                      return (
                        <label
                          key={sec.id}
                          className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 hover:bg-[var(--interactive-hover)]"
                        >
                          <input
                            type="checkbox"
                            checked={visible}
                            onChange={() => void toggleWorkStatusSectionHidden(sec.id)}
                          />
                          <span style={{ color: 'var(--foreground)' }}>{sec.label}</span>
                        </label>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setWorkStatusOpen(false)}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[var(--interactive-hover)]"
              style={{ color: 'var(--muted-foreground)' }}
              title="收起工作状态卡片"
            >
              <X className="h-[13px] w-[13px]" />
            </button>
          </div>

          {/* Auto-sizing content body (scrolls only when exceeding max-height) */}
          <div className="oc-hide-scrollbar overflow-y-auto p-2.5 [&>section:first-child>button]:pr-12">
            {!hiddenSet.has('status') && (
              <WorkStatusSection
                id="status"
                title="工作状态"
                icon={<Gauge className="h-[13px] w-[13px]" />}
                summary={
                  needsPermission
                    ? '待确认'
                    : session?.busy
                      ? '运行中'
                      : status.state === 'connected'
                        ? '就绪'
                        : '离线'
                }
                expanded={workStatusExpanded.status ?? true}
                onToggle={() => toggleWorkStatusExpanded('status')}
              >
                <WorkRow
                  icon={
                    needsPermission ? (
                      <ShieldAlert className="h-[13px] w-[13px]" style={{ color: 'var(--status-warning)' }} />
                    ) : session?.busy ? (
                      <Loader2 className="h-[13px] w-[13px] animate-spin" style={{ color: 'var(--primary)' }} />
                    ) : (
                      <Activity className="h-[13px] w-[13px]" style={{ color: 'var(--status-success)' }} />
                    )
                  }
                  label="运行态"
                  value={needsPermission ? '等待权限' : session?.busy ? '执行中' : '空闲'}
                />
                <WorkRow
                  label="ACP 引擎"
                  value={status.agentInfo?.version ? `v${status.agentInfo.version}` : status.state}
                />
                <WorkRow
                  label="当前模式"
                  value={(() => {
                    const src = session || status.defaults;
                    const modeCfg = src?.configOptions.find((c) => c.category === 'mode' || c.id === 'mode');
                    const modeVal = session
                      ? modeCfg?.currentValue || session.currentModeId
                      : draftConfigValues[modeCfg?.id || 'mode'] || draftModeId || modeCfg?.currentValue || src?.currentModeId;
                    return (
                      modeCfg?.options?.find((o) => o.value === modeVal)?.name ||
                      src?.availableModes.find((m) => m.id === modeVal)?.name ||
                      modeVal ||
                      'Default'
                    );
                  })()}
                />
                <WorkRow
                  label="当前模型"
                  value={(() => {
                    const src = session || status.defaults;
                    const modelCfg = src?.configOptions.find((c) => c.category === 'model' || c.id === 'model');
                    const modelVal = session
                      ? modelCfg?.currentValue || session.currentModelId
                      : draftConfigValues[modelCfg?.id || 'model'] || draftModelId || modelCfg?.currentValue || src?.currentModelId;
                    return (
                      modelCfg?.options?.find((o) => o.value === modelVal)?.name ||
                      src?.availableModels.find((m) => m.id === modelVal)?.name ||
                      modelVal ||
                      'Gemini'
                    );
                  })()}
                />
                <WorkRow label="对话轮次" value={String(userTurns)} />
                <WorkRow label="上轮耗时" value={formatDuration(session?.lastTurnDurationMs)} />
              </WorkStatusSection>
            )}

            {!hiddenSet.has('tasks') && (
              <WorkStatusSection
                id="tasks"
                title="执行计划"
                icon={<ListTodo className="h-[13px] w-[13px]" />}
                summary={planTotal > 0 ? `${planDone}/${planTotal}` : undefined}
                expanded={workStatusExpanded.tasks ?? true}
                onToggle={() => toggleWorkStatusExpanded('tasks')}
              >
                {latestPlan && planTotal > 0 ? (
                  <>
                    <div
                      className="mx-1 mb-1.5 h-1 overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--elevated)' }}
                    >
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: 'var(--primary)' }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.round((planDone / planTotal) * 100)}%` }}
                        transition={FRAMER_EXIT_TRANSITION}
                      />
                    </div>
                    {latestPlan.entries.map((entry, idx) => (
                      <WorkRow
                        key={idx}
                        icon={
                          entry.status === 'completed' ? (
                            <CheckCircle2 className="h-[13px] w-[13px]" style={{ color: 'var(--status-success)' }} />
                          ) : entry.status === 'in_progress' ? (
                            <Loader2
                              className="h-[13px] w-[13px] animate-spin"
                              style={{ color: 'var(--primary)' }}
                            />
                          ) : (
                            <Circle className="h-[13px] w-[13px]" style={{ color: 'var(--muted-foreground)' }} />
                          )
                        }
                        label={entry.content}
                        muted={entry.status === 'completed'}
                      />
                    ))}
                  </>
                ) : (
                  <div className="px-1 py-1 text-[12px]" style={{ color: 'var(--muted-foreground)' }}>
                    当前会话暂无步骤计划
                  </div>
                )}
              </WorkStatusSection>
            )}

            {!hiddenSet.has('activity') && (
              <WorkStatusSection
                id="activity"
                title="工具活动"
                icon={<Wrench className="h-[13px] w-[13px]" />}
                summary={recentTools.length > 0 ? String(recentTools.length) : undefined}
                expanded={workStatusExpanded.activity ?? true}
                onToggle={() => toggleWorkStatusExpanded('activity')}
              >
                {recentTools.length > 0 ? (
                  recentTools.map((tc) => (
                    <WorkRow
                      key={tc.toolCallId}
                      icon={
                        tc.status === 'completed' ? (
                          <CheckCircle2 className="h-[13px] w-[13px]" style={{ color: 'var(--status-success)' }} />
                        ) : tc.status === 'failed' ? (
                          <XCircle className="h-[13px] w-[13px]" style={{ color: 'var(--status-error)' }} />
                        ) : (
                          <Loader2 className="h-[13px] w-[13px] animate-spin" style={{ color: 'var(--primary)' }} />
                        )
                      }
                      label={tc.title}
                      value={tc.toolKind}
                    />
                  ))
                ) : (
                  <div className="px-1 py-1 text-[12px]" style={{ color: 'var(--muted-foreground)' }}>
                    暂无工具调用记录
                  </div>
                )}
              </WorkStatusSection>
            )}

            {!hiddenSet.has('files') && (
              <WorkStatusSection
                id="files"
                title="涉及文件"
                icon={<FileCode2 className="h-[13px] w-[13px]" />}
                summary={session?.touchedFiles?.length ? String(session.touchedFiles.length) : undefined}
                expanded={workStatusExpanded.files ?? true}
                onToggle={() => toggleWorkStatusExpanded('files')}
              >
                {session?.touchedFiles && session.touchedFiles.length > 0 ? (
                  session.touchedFiles.slice(0, 10).map((f) => (
                    <WorkRow
                      key={f.path}
                      icon={
                        f.kind === 'edit' ? (
                          <FileEdit className="h-[13px] w-[13px]" style={{ color: 'var(--primary)' }} />
                        ) : (
                          <FileCode2 className="h-[13px] w-[13px]" style={{ color: 'var(--muted-foreground)' }} />
                        )
                      }
                      label={fileBasename(f.path)}
                      value={f.kind === 'edit' ? '改' : '读'}
                      detail={f.path}
                    />
                  ))
                ) : (
                  <div className="px-1 py-1 text-[12px]" style={{ color: 'var(--muted-foreground)' }}>
                    本轮尚未触达工作区文件
                  </div>
                )}
              </WorkStatusSection>
            )}

            {!hiddenSet.has('subagents') && (
              <WorkStatusSection
                id="subagents"
                title="子智能体"
                icon={<Bot className="h-[13px] w-[13px]" />}
                summary="占位"
                expanded={workStatusExpanded.subagents ?? false}
                onToggle={() => toggleWorkStatusExpanded('subagents')}
              >
                <div className="px-1 py-1 text-[12px]" style={{ color: 'var(--muted-foreground)' }}>
                  ACP 子智能体实时树视图已预留入口，待后续指令接入。
                </div>
              </WorkStatusSection>
            )}

            {!hiddenSet.has('mcp') && (
              <WorkStatusSection
                id="mcp"
                title="MCP 服务"
                icon={<Plug className="h-[13px] w-[13px]" />}
                summary="占位"
                expanded={workStatusExpanded.mcp ?? false}
                onToggle={() => toggleWorkStatusExpanded('mcp')}
              >
                <div className="px-1 py-1 text-[12px]" style={{ color: 'var(--muted-foreground)' }}>
                  本地 MCP 状态与快捷切换已预留入口，待后续指令接入。
                </div>
              </WorkStatusSection>
            )}
          </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
