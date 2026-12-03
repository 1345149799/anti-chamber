// PowerTools-inspired Overview & Work Status Sidebar for Anti-Chamber

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileCode2,
  FileDiff,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  MoreVertical,
  Pin,
  Puzzle,
  TerminalSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { FRAMER_LAYOUT_TRANSITION, FRAMER_POPUP_TRANSITION } from '../../lib/motion/springs';
import { useChamberStore } from '../../store/useChamberStore';
import type { PlanBlock, PromptAttachment, ToolCallBlock, TouchedFile, WorkStatusSectionId } from '../../types';

export const OVERVIEW_SECTIONS: Array<{ id: WorkStatusSectionId; label: string; desc: string }> = [
  { id: 'pull_requests', label: 'Pull Requests', desc: '关联的 Pull Request 记录（占位）' },
  { id: 'subagents', label: '子智能体', desc: '当前会话派发的子智能体与蜂群任务' },
  { id: 'side_chats', label: '侧边对话', desc: '快速旁支对话入口（占位）' },
  { id: 'background_tasks', label: '后台任务', desc: '命令执行与后台任务调用计数与明细' },
  { id: 'goals', label: '目标', desc: 'ACP 实时同步的执行计划与目标步骤' },
  { id: 'docs', label: '文档', desc: '本轮阅读的 Markdown 与参考文档' },
  { id: 'artifacts', label: '产物', desc: '会话生成的计划、Walkthrough 与文档产物' },
  { id: 'links', label: '链接', desc: '对话中出现的可跳转外部链接' },
  { id: 'modified_files', label: '已修改文件', desc: '本轮修改与触达的工作区文件清单' },
  { id: 'uploaded_files', label: '上传文件', desc: '本轮附加的图片与 @引用 文件' },
  { id: 'skills_used', label: 'Skills Used', desc: '自动识别本轮调用的 Skill 技能包' },
  { id: 'task_progress', label: '任务进度', desc: '实时运行态、粒子球状态与工具耗时时间线' },
];

function formatShortDuration(ms?: number): string {
  if (ms === undefined || ms < 0) return '—';
  if (ms < 100) return '0.1s';
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const m = Math.floor(ms / 60_000);
  const s = Math.round((ms % 60_000) / 1000);
  return `${m}m${s}s`;
}

function fileBasename(p: string): string {
  const parts = p.replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] || p;
}

function normalizeDisplayPath(p: string): string {
  const norm = p.replace(/\\/g, '/');
  if (/^[A-Za-z]:\//.test(norm)) {
    return `/${norm[0].toLowerCase()}:${norm.slice(2)}`;
  }
  return norm;
}

function prettyArtifactTitle(filePath: string): string {
  const base = fileBasename(filePath).replace(/\.md$/i, '');
  return base
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Color-coded file-type micro badge matching PowerTools / IDE file icons */
function FileTypeGlyph({ path }: { path: string }) {
  const ext = fileBasename(path).split('.').pop()?.toLowerCase() || '';
  if (ext === 'css' || ext === 'scss') {
    return (
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center font-mono text-[10px] font-bold" style={{ color: '#2563eb' }}>
        {'{}'}
      </span>
    );
  }
  if (ext === 'json') {
    return (
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] font-mono text-[8.5px] font-bold" style={{ color: '#0d9488', backgroundColor: 'rgba(13,148,136,0.12)' }}>
        JS
      </span>
    );
  }
  if (ext === 'ts' || ext === 'tsx') {
    return (
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] font-mono text-[8.5px] font-bold" style={{ color: '#2563eb', backgroundColor: 'rgba(37,99,235,0.12)' }}>
        TS
      </span>
    );
  }
  if (ext === 'js' || ext === 'jsx' || ext === 'mjs') {
    return (
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] font-mono text-[8.5px] font-bold" style={{ color: '#d97706', backgroundColor: 'rgba(217,119,6,0.12)' }}>
        JS
      </span>
    );
  }
  if (ext === 'md' || ext === 'mdx') {
    return <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: '#7c3aed' }} />;
  }
  return <FileCode2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />;
}

/** Subtle PowerTools-style dotted particle orb SVG */
function StatusParticleOrb({ active, warning }: { active: boolean; warning?: boolean }) {
  const dots = [
    [16, 4, 1.1], [22, 6, 0.9], [26, 10, 1.2], [28, 16, 1.0], [26, 22, 1.1],
    [22, 26, 0.9], [16, 28, 1.1], [10, 26, 1.0], [6, 22, 0.9], [4, 16, 1.2],
    [6, 10, 1.0], [10, 6, 0.9], [16, 10, 1.0], [21, 13, 1.1], [21, 19, 0.9],
    [16, 22, 1.1], [11, 19, 1.0], [11, 13, 0.9], [16, 16, 1.2], [13, 9, 0.7],
    [19, 9, 0.7], [23, 16, 0.8], [19, 23, 0.7], [13, 23, 0.8], [9, 16, 0.8],
  ];
  const color = warning ? 'var(--status-warning)' : active ? 'var(--primary)' : 'var(--muted-foreground)';
  return (
    <motion.svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      className="shrink-0"
      animate={active ? { rotate: 360 } : { rotate: 0 }}
      transition={active ? { duration: 14, repeat: Infinity, ease: 'linear' } : { duration: 0.4 }}
      aria-hidden="true"
    >
      {dots.map(([cx, cy, r], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={r}
          fill={color}
          opacity={active ? 0.5 + (i % 5) * 0.1 : 0.32 + (i % 4) * 0.12}
        />
      ))}
    </motion.svg>
  );
}

interface OverviewSectionProps {
  title: string;
  count?: number;
  highlightBadge?: boolean;
  expanded: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
}

function OverviewSection({
  title,
  count,
  highlightBadge,
  expanded,
  onToggle,
  children,
}: OverviewSectionProps) {
  return (
    <section className="border-t py-2" style={{ borderColor: 'var(--divider)' }}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-1.5 px-3 py-0.5 text-left transition-colors hover:opacity-85"
      >
        <span className="text-[12px] font-medium" style={{ color: 'var(--muted-foreground)' }}>
          {title}
        </span>
        {typeof count === 'number' && count > 0 && (
          <span
            className="inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-[1px] font-mono text-[10.5px] font-semibold tabular-nums"
            style={{
              backgroundColor: highlightBadge ? 'var(--user-bubble-bg)' : 'var(--elevated)',
              color: highlightBadge ? 'var(--primary)' : 'var(--muted-foreground)',
            }}
          >
            {count}
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && children && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={FRAMER_LAYOUT_TRANSITION}
            className="overflow-hidden"
          >
            <div className="mt-1.5 space-y-1 px-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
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
    activeContextPanel,
    workStatusOpen,
    workStatusExpanded,
    toggleContextPanel,
    openSettings,
    toggleWorkStatusExpanded,
    toggleWorkStatusSectionHidden,
  } = useChamberStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [showAllFiles, setShowAllFiles] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const session = sessions.find((s) => s.id === activeSessionId) || null;
  const hiddenSet = useMemo(
    () => new Set(settings?.workStatusHiddenSections || []),
    [settings?.workStatusHiddenSections]
  );

  // Extract live structured data from the active ACP session
  const overview = useMemo(() => {
    const empty = {
      latestPlan: null as PlanBlock | null,
      allTools: [] as ToolCallBlock[],
      subagentTools: [] as ToolCallBlock[],
      bgTaskTools: [] as ToolCallBlock[],
      artifacts: [] as TouchedFile[],
      docs: [] as TouchedFile[],
      modifiedFiles: [] as TouchedFile[],
      uploadedFiles: [] as PromptAttachment[],
      skillsUsed: [] as string[],
      links: [] as string[],
      needsPermission: false,
    };
    if (!session) return empty;

    let plan: PlanBlock | null = null;
    const tools: ToolCallBlock[] = [];
    const subagents: ToolCallBlock[] = [];
    const bgTasks: ToolCallBlock[] = [];
    const uploads: PromptAttachment[] = [];
    const skillSet = new Set<string>();
    const linkSet = new Set<string>();
    const knownCmds = new Set((session.availableCommands || []).map((c) => c.name.toLowerCase()));

    for (const msg of session.messages) {
      if (msg.attachments?.length) {
        uploads.push(...msg.attachments);
      }
      for (const b of msg.blocks) {
        if (b.kind === 'plan') {
          plan = b;
        } else if (b.kind === 'text') {
          // Detect /skill invocations in user messages
          if (msg.role === 'user') {
            const cmdMatches = b.text.matchAll(/(?:^|\s)\/([a-zA-Z0-9_-]+)/g);
            for (const m of cmdMatches) {
              const name = m[1];
              if (knownCmds.size === 0 || knownCmds.has(name.toLowerCase())) {
                skillSet.add(name);
              }
            }
          }
          // Extract URLs
          const urlMatches = b.text.matchAll(/https?:\/\/[^\s)>"'`]+/g);
          for (const m of urlMatches) {
            linkSet.add(m[0].replace(/[.,;!?]+$/, ''));
          }
        } else if (b.kind === 'tool_call') {
          tools.push(b);
          const hay = `${b.title} ${b.toolKind || ''}`.toLowerCase();
          if (hay.includes('subagent') || hay.includes('swarm') || hay.includes('agent')) {
            subagents.push(b);
          }
          if (
            hay.includes('command') ||
            hay.includes('terminal') ||
            hay.includes('bash') ||
            hay.includes('shell') ||
            hay.includes('execute') ||
            hay.includes('task')
          ) {
            bgTasks.push(b);
          }
          // Detect SKILL.md reads in rawInput or title
          const rawStr = JSON.stringify(b.rawInput || '') + ' ' + b.title;
          const skillPathMatch = rawStr.match(/skills[\\/]([^\\/"]+)[\\/]SKILL\.md/i);
          if (skillPathMatch && skillPathMatch[1]) {
            skillSet.add(skillPathMatch[1]);
          }
        }
      }
    }

    const touched = session.touchedFiles || [];
    for (const f of touched) {
      const m = f.path.match(/skills[\\/]([^\\/]+)[\\/]SKILL\.md/i);
      if (m && m[1]) skillSet.add(m[1]);
    }

    const artifacts = touched.filter(
      (f) =>
        /\.md$/i.test(f.path) &&
        (f.kind === 'edit' || /walkthrough|implementation_plan|plan|task/i.test(fileBasename(f.path)))
    );
    const artifactPaths = new Set(artifacts.map((a) => a.path.toLowerCase()));
    const docs = touched.filter((f) => /\.md$/i.test(f.path) && !artifactPaths.has(f.path.toLowerCase()));
    const edited = touched.filter((f) => f.kind === 'edit');
    const modifiedFiles = edited.length > 0 ? edited : touched;

    return {
      latestPlan: plan,
      allTools: tools,
      subagentTools: subagents,
      bgTaskTools: bgTasks,
      artifacts,
      docs,
      modifiedFiles,
      uploadedFiles: uploads,
      skillsUsed: Array.from(skillSet),
      links: Array.from(linkSet).slice(0, 12),
      needsPermission: pendingPermissions.some((p) => p.sessionId === session.id),
    };
  }, [session, pendingPermissions]);

  const activeModelLabel = useMemo(() => {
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
  }, [session, status.defaults, draftConfigValues, draftModelId]);

  const activeModeLabel = useMemo(() => {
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
  }, [session, status.defaults, draftConfigValues, draftModeId]);

  const isExpanded = (id: WorkStatusSectionId, fallback: boolean) => workStatusExpanded[id] ?? fallback;
  const toggleSection = (id: WorkStatusSectionId, fallback: boolean) =>
    toggleWorkStatusExpanded(id, isExpanded(id, fallback));

  const recentTimelineTools = overview.allTools.slice(-8);
  const visibleFiles = showAllFiles ? overview.modifiedFiles : overview.modifiedFiles.slice(0, 4);

  const quickNavItems = [
    {
      id: 'diff' as const,
      label: '审查',
      icon: FileDiff,
      active: activeContextPanel === 'diff',
      onClick: () => toggleContextPanel('diff'),
    },
    {
      id: 'files' as const,
      label: '文件',
      icon: FileText,
      active: activeContextPanel === 'files',
      onClick: () => toggleContextPanel('files'),
    },
    {
      id: 'terminal' as const,
      label: '终端',
      icon: TerminalSquare,
      active: activeContextPanel === 'terminal',
      onClick: () => toggleContextPanel('terminal'),
    },
    {
      id: 'extensions' as const,
      label: '插件',
      icon: Puzzle,
      active: false,
      onClick: () => openSettings('extensions'),
    },
  ];

  return (
    <AnimatePresence initial={false}>
      {workStatusOpen && (
        <motion.aside
          aria-label="概览侧栏"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: pinned ? 276 : 284, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={FRAMER_LAYOUT_TRANSITION}
          className={
            pinned
              ? 'flex h-full shrink-0 overflow-hidden border-l select-none'
              : 'flex shrink-0 self-start overflow-hidden py-2.5 pr-2.5 pl-1 select-none'
          }
          style={{
            borderColor: pinned ? 'var(--divider)' : undefined,
            backgroundColor: pinned ? 'var(--background)' : undefined,
            maxHeight: '100%',
          }}
        >
          <div
            className={
              pinned
                ? 'relative flex h-full w-[276px] shrink-0 flex-col overflow-hidden'
                : 'oc-floating relative flex max-h-[calc(100vh-4.5rem)] w-[272px] shrink-0 flex-col overflow-hidden rounded-[12px] border backdrop-blur-md'
            }
            style={
              pinned
                ? { backgroundColor: 'var(--background)' }
                : {
                    backgroundColor: 'color-mix(in srgb, var(--popover) 96%, transparent)',
                    borderColor: 'var(--oc-edge)',
                  }
            }
          >
            {/* Overview Header: 概览 + Pin + ⋮ 自定义显示项 */}
            <div className="flex h-9 shrink-0 items-center justify-between px-3 pt-1">
              <span className="text-[12px] font-medium" style={{ color: 'var(--muted-foreground)' }}>
                概览
              </span>

              <div className="flex items-center gap-0.5" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setPinned((v) => !v)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[var(--interactive-hover)]"
                  style={{ color: pinned ? 'var(--primary)' : 'var(--muted-foreground)' }}
                  title={pinned ? '取消固定（切换为自适应悬浮卡片）' : '固定为常驻概览侧栏'}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>

                <div className="relative">
                  <button
                    type="button"
                    aria-label="自定义显示项"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((v) => !v)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[var(--interactive-hover)]"
                    style={{ color: menuOpen ? 'var(--foreground)' : 'var(--muted-foreground)' }}
                    title="自定义显示项"
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </button>

                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        role="menu"
                        aria-label="自定义显示项"
                        initial={{ opacity: 0, scale: 0.96, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: -2 }}
                        transition={FRAMER_POPUP_TRANSITION}
                        className="oc-floating absolute top-7 right-0 z-40 w-44 rounded-xl border py-1.5 text-[12.5px]"
                        style={{
                          backgroundColor: 'var(--popover)',
                          borderColor: 'var(--oc-edge)',
                        }}
                      >
                        <div
                          className="px-3 py-1 text-[11px] font-medium"
                          style={{ color: 'var(--muted-foreground)' }}
                        >
                          自定义显示项
                        </div>
                        <div className="max-h-[min(460px,75vh)] overflow-y-auto py-0.5">
                          {OVERVIEW_SECTIONS.map((sec) => {
                            const visible = !hiddenSet.has(sec.id);
                            return (
                              <button
                                key={sec.id}
                                type="button"
                                role="menuitemcheckbox"
                                aria-checked={visible}
                                onClick={() => void toggleWorkStatusSectionHidden(sec.id)}
                                className="flex w-full items-center justify-between px-3 py-1.5 text-left transition-colors hover:bg-[var(--interactive-hover)]"
                                style={{ color: 'var(--foreground)' }}
                              >
                                <span className="truncate">{sec.label}</span>
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 transition-opacity"
                                  style={{
                                    color: 'var(--foreground)',
                                    opacity: visible ? 0.85 : 0,
                                  }}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="oc-hide-scrollbar flex-1 overflow-y-auto pb-3">
              {/* Top Quick Navigation: 审查 / 文件 / 终端 / 插件 */}
              <div className="space-y-0.5 px-2 pb-2">
                {quickNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] font-medium transition-colors hover:bg-[var(--interactive-hover)]"
                      style={{
                        backgroundColor: item.active ? 'var(--user-bubble-bg)' : 'transparent',
                        color: item.active ? 'var(--primary)' : 'var(--foreground)',
                      }}
                    >
                      <Icon
                        className="h-4 w-4 shrink-0"
                        style={{ color: item.active ? 'var(--primary)' : 'var(--muted-foreground)' }}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Pull Requests */}
              {!hiddenSet.has('pull_requests') && (
                <OverviewSection
                  title="Pull Requests"
                  count={0}
                  expanded={isExpanded('pull_requests', false)}
                  onToggle={() => toggleSection('pull_requests', false)}
                >
                  <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                    暂无关联 Pull Request（外观占位）
                  </div>
                </OverviewSection>
              )}

              {/* 子智能体 */}
              {!hiddenSet.has('subagents') && (
                <OverviewSection
                  title="子智能体"
                  count={overview.subagentTools.length}
                  expanded={isExpanded('subagents', overview.subagentTools.length > 0)}
                  onToggle={() => toggleSection('subagents', overview.subagentTools.length > 0)}
                >
                  {overview.subagentTools.length > 0 ? (
                    overview.subagentTools.map((tc) => (
                      <div key={tc.toolCallId} className="flex items-center gap-2 py-0.5 text-[12.5px]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              tc.status === 'completed'
                                ? 'var(--status-success)'
                                : tc.status === 'failed'
                                  ? 'var(--status-error)'
                                  : 'var(--primary)',
                          }}
                        />
                        <span className="min-w-0 flex-1 truncate font-medium" style={{ color: 'var(--foreground)' }}>
                          {tc.title}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      当前会话暂无子智能体调用
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 侧边对话 */}
              {!hiddenSet.has('side_chats') && (
                <OverviewSection
                  title="侧边对话"
                  count={0}
                  expanded={isExpanded('side_chats', false)}
                  onToggle={() => toggleSection('side_chats', false)}
                >
                  <button
                    type="button"
                    onClick={() => toast.info('侧边对话为外观占位入口，待后续指令接入')}
                    className="flex w-full items-center gap-2 rounded-md py-1 text-left text-[12.5px] transition-colors hover:bg-[var(--interactive-hover)]"
                    style={{ color: 'var(--fg-secondary)' }}
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                    <span className="truncate">新建旁支对话（占位）</span>
                  </button>
                </OverviewSection>
              )}

              {/* 后台任务 */}
              {!hiddenSet.has('background_tasks') && (
                <OverviewSection
                  title="后台任务"
                  count={overview.bgTaskTools.length}
                  expanded={isExpanded('background_tasks', false)}
                  onToggle={() => toggleSection('background_tasks', false)}
                >
                  {overview.bgTaskTools.length > 0 ? (
                    overview.bgTaskTools.slice(-8).reverse().map((tc) => (
                      <div key={tc.toolCallId} className="flex items-center justify-between gap-2 py-0.5 text-[12px]">
                        <span className="min-w-0 flex-1 truncate" style={{ color: 'var(--fg-secondary)' }} title={tc.title}>
                          {tc.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums" style={{ color: 'var(--muted-foreground)' }}>
                          {tc.startedAt && tc.endedAt ? formatShortDuration(tc.endedAt - tc.startedAt) : tc.status}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      暂无后台命令记录
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 目标 (ACP Plan) */}
              {!hiddenSet.has('goals') && (
                <OverviewSection
                  title="目标"
                  count={overview.latestPlan?.entries.length || 0}
                  expanded={isExpanded('goals', Boolean(overview.latestPlan?.entries.length))}
                  onToggle={() => toggleSection('goals', Boolean(overview.latestPlan?.entries.length))}
                >
                  {overview.latestPlan && overview.latestPlan.entries.length > 0 ? (
                    overview.latestPlan.entries.map((entry, idx) => (
                      <div key={idx} className="flex items-start gap-2 py-0.5 text-[12.5px]">
                        {entry.status === 'completed' ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--status-success)' }} />
                        ) : entry.status === 'in_progress' ? (
                          <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" style={{ color: 'var(--primary)' }} />
                        ) : (
                          <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                        )}
                        <span
                          className="min-w-0 flex-1 leading-snug"
                          style={{
                            color: entry.status === 'completed' ? 'var(--muted-foreground)' : 'var(--foreground)',
                          }}
                        >
                          {entry.content}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      当前会话暂无目标步骤
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 文档 */}
              {!hiddenSet.has('docs') && (
                <OverviewSection
                  title="文档"
                  count={overview.docs.length}
                  expanded={isExpanded('docs', false)}
                  onToggle={() => toggleSection('docs', false)}
                >
                  {overview.docs.length > 0 ? (
                    overview.docs.map((doc) => (
                      <div key={doc.path} className="flex items-center gap-2 py-0.5 text-[12.5px]" title={doc.path}>
                        <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                        <span className="truncate font-medium" style={{ color: 'var(--foreground)' }}>
                          {fileBasename(doc.path)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      暂无关联文档
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 产物 */}
              {!hiddenSet.has('artifacts') && (
                <OverviewSection
                  title="产物"
                  count={overview.artifacts.length}
                  expanded={isExpanded('artifacts', overview.artifacts.length > 0)}
                  onToggle={() => toggleSection('artifacts', overview.artifacts.length > 0)}
                >
                  {overview.artifacts.length > 0 ? (
                    overview.artifacts.map((art) => {
                      const isWalk = /walkthrough/i.test(art.path);
                      return (
                        <div
                          key={art.path}
                          className="flex items-center gap-2 rounded-md py-1 text-[13px]"
                          title={art.path}
                        >
                          {isWalk ? (
                            <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                          ) : (
                            <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                          )}
                          <span className="truncate font-medium" style={{ color: 'var(--foreground)' }}>
                            {prettyArtifactTitle(art.path)}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      暂无会话产物
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 链接 */}
              {!hiddenSet.has('links') && (
                <OverviewSection
                  title="链接"
                  count={overview.links.length}
                  expanded={isExpanded('links', false)}
                  onToggle={() => toggleSection('links', false)}
                >
                  {overview.links.length > 0 ? (
                    overview.links.map((url) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 py-0.5 text-[12px] hover:underline"
                        style={{ color: 'var(--primary)' }}
                        title={url}
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">{url.replace(/^https?:\/\//, '')}</span>
                      </a>
                    ))
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      暂无对话链接
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 已修改文件 */}
              {!hiddenSet.has('modified_files') && (
                <OverviewSection
                  title="已修改文件"
                  count={overview.modifiedFiles.length}
                  expanded={isExpanded('modified_files', overview.modifiedFiles.length > 0)}
                  onToggle={() => toggleSection('modified_files', overview.modifiedFiles.length > 0)}
                >
                  {overview.modifiedFiles.length > 0 ? (
                    <>
                      <div className="space-y-1">
                        {visibleFiles.map((f) => (
                          <div
                            key={f.path}
                            className="flex items-baseline gap-1.5 rounded py-0.5 text-[12.5px]"
                            title={f.path}
                          >
                            <FileTypeGlyph path={f.path} />
                            <span className="shrink-0 font-semibold" style={{ color: 'var(--foreground)' }}>
                              {fileBasename(f.path)}
                            </span>
                            <span
                              className="min-w-0 flex-1 truncate font-mono text-[11px]"
                              style={{ color: 'var(--muted-foreground)' }}
                            >
                              {normalizeDisplayPath(f.path)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {overview.modifiedFiles.length > 4 && (
                        <button
                          type="button"
                          onClick={() => setShowAllFiles((v) => !v)}
                          className="mt-1 text-[12px] font-medium transition-opacity hover:opacity-80"
                          style={{ color: 'var(--muted-foreground)' }}
                        >
                          {showAllFiles ? '收起列表' : `查看全部 (${overview.modifiedFiles.length})`}
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      本轮尚未修改工作区文件
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 上传文件 */}
              {!hiddenSet.has('uploaded_files') && (
                <OverviewSection
                  title="上传文件"
                  count={overview.uploadedFiles.length}
                  expanded={isExpanded('uploaded_files', overview.uploadedFiles.length > 0)}
                  onToggle={() => toggleSection('uploaded_files', overview.uploadedFiles.length > 0)}
                >
                  {overview.uploadedFiles.length > 0 ? (
                    overview.uploadedFiles.map((att) => (
                      <div key={att.id} className="flex items-center gap-2 py-0.5 text-[12.5px]">
                        {att.kind === 'image' ? (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                        )}
                        <span className="truncate" style={{ color: 'var(--foreground)' }}>
                          {att.name}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      暂无上传或引用附件
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* Skills Used */}
              {!hiddenSet.has('skills_used') && (
                <OverviewSection
                  title="Skills Used"
                  count={overview.skillsUsed.length}
                  expanded={isExpanded('skills_used', overview.skillsUsed.length > 0)}
                  onToggle={() => toggleSection('skills_used', overview.skillsUsed.length > 0)}
                >
                  {overview.skillsUsed.length > 0 ? (
                    overview.skillsUsed.map((skill) => (
                      <div key={skill} className="flex items-center gap-2 py-0.5 text-[13px]">
                        <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                        <span className="truncate font-medium" style={{ color: 'var(--foreground)' }}>
                          {skill}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      本轮尚未触发 Skill
                    </div>
                  )}
                </OverviewSection>
              )}

              {/* 任务进度 (PowerTools Particle Orb + Vertical Tool Timeline) */}
              {!hiddenSet.has('task_progress') && (
                <OverviewSection
                  title="任务进度"
                  count={overview.allTools.length}
                  highlightBadge
                  expanded={isExpanded('task_progress', true)}
                  onToggle={() => toggleSection('task_progress', true)}
                >
                  {/* Particle orb + live status headline */}
                  <div className="flex items-center gap-2.5 py-1">
                    <StatusParticleOrb
                      active={Boolean(session?.busy)}
                      warning={overview.needsPermission}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold" style={{ color: 'var(--foreground)' }}>
                        {overview.needsPermission
                          ? '等待权限确认'
                          : session?.busy
                            ? '等待模型响应'
                            : status.state === 'connected'
                              ? '空闲就绪'
                              : 'ACP 未连接'}
                      </div>
                      <div
                        className="truncate font-mono text-[10.5px]"
                        style={{ color: 'var(--muted-foreground)' }}
                        title={`${activeModelLabel} / ${activeModeLabel}`}
                      >
                        {activeModelLabel} / {activeModeLabel}
                      </div>
                      {session?.contextUsage && session.contextUsage.size > 0 && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <div
                            className="h-1 flex-1 overflow-hidden rounded-full"
                            style={{ backgroundColor: 'var(--elevated)' }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, Math.round((session.contextUsage.used / session.contextUsage.size) * 100))}%`,
                                backgroundColor: 'var(--primary)',
                              }}
                            />
                          </div>
                          <span className="font-mono text-[10px] tabular-nums" style={{ color: 'var(--muted-foreground)' }}>
                            {Math.round((session.contextUsage.used / session.contextUsage.size) * 100)}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Vertical timeline of tool calls with real durations */}
                  {recentTimelineTools.length > 0 ? (
                    <div className="relative mt-2 ml-2 space-y-2 border-l pl-3.5" style={{ borderColor: 'var(--divider)' }}>
                      {recentTimelineTools.map((tc) => {
                        const dotColor =
                          tc.status === 'completed'
                            ? '#22c55e'
                            : tc.status === 'failed'
                              ? 'var(--status-error)'
                              : 'var(--primary)';
                        const durationMs =
                          tc.startedAt && tc.endedAt
                            ? tc.endedAt - tc.startedAt
                            : tc.startedAt && tc.status === 'in_progress'
                              ? Date.now() - tc.startedAt
                              : undefined;
                        return (
                          <div key={tc.toolCallId} className="relative flex items-center justify-between gap-2 text-[12px]">
                            <span
                              className={`absolute -left-[18px] h-[7px] w-[7px] rounded-full ${
                                tc.status === 'in_progress' ? 'animate-pulse' : ''
                              }`}
                              style={{ backgroundColor: dotColor }}
                            />
                            <span
                              className="min-w-0 flex-1 truncate"
                              style={{ color: 'var(--fg-secondary)' }}
                              title={tc.title}
                            >
                              {tc.title}
                            </span>
                            <span
                              className="shrink-0 font-mono text-[11px] tabular-nums"
                              style={{ color: 'var(--muted-foreground)' }}
                            >
                              {formatShortDuration(durationMs)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="pt-1 font-mono text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
                      {session?.lastTurnDurationMs
                        ? `上轮耗时 ${formatShortDuration(session.lastTurnDurationMs)}`
                        : `ACP v${status.agentInfo?.version || '1'}`}
                    </div>
                  )}
                </OverviewSection>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
