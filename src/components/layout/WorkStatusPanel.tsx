// PowerTools-inspired Auto-Height Floating Overview Card for Anti-Chamber

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ExternalLink,
  FileCode2,
  FileDiff,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  MoreVertical,
  Puzzle,
  TerminalSquare,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { FRAMER_LAYOUT_TRANSITION, FRAMER_POPUP_TRANSITION } from '../../lib/motion/springs';
import { useChamberStore } from '../../store/useChamberStore';
import type { PlanBlock, PromptAttachment, ToolCallBlock, TouchedFile, WorkStatusSectionId } from '../../types';

export const OVERVIEW_SECTIONS: Array<{ id: WorkStatusSectionId; label: string; desc: string }> = [
  { id: 'pull_requests', label: 'Pull Requests', desc: '关联的 Pull Request 记录（有数据时自动载入）' },
  { id: 'subagents', label: '子智能体', desc: '当前会话派发的子智能体与蜂群任务（有数据时自动载入）' },
  { id: 'side_chats', label: '侧边对话', desc: '旁支对话记录（有数据时自动载入）' },
  { id: 'background_tasks', label: '后台任务', desc: '命令执行与后台任务调用计数与明细（有数据时自动载入）' },
  { id: 'goals', label: '目标', desc: 'ACP 实时同步的执行计划与目标步骤（有数据时自动载入）' },
  { id: 'docs', label: '文档', desc: '本轮阅读的 Markdown 与参考文档（有数据时自动载入）' },
  { id: 'artifacts', label: '产物', desc: '会话生成的计划、Walkthrough 与文档产物（有数据时自动载入）' },
  { id: 'links', label: '链接', desc: '对话中出现的可跳转外部链接（有数据时自动载入）' },
  { id: 'modified_files', label: '已修改文件', desc: '本轮修改与触达的工作区文件清单（有数据时自动载入）' },
  { id: 'uploaded_files', label: '上传文件', desc: '本轮附加的图片与 @引用 文件（有数据时自动载入）' },
  { id: 'skills_used', label: 'Skills Used', desc: '自动识别本轮调用的 Skill 技能包（有数据时自动载入）' },
  { id: 'task_progress', label: '任务进度', desc: '常驻实时运行态、粒子球状态与工具耗时时间线' },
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

function handleFileRowClick(filePath: string) {
  if (window.antiChamberDesktop?.showItemInFolder) {
    void window.antiChamberDesktop.showItemInFolder(filePath);
    return;
  }
  void navigator.clipboard?.writeText(filePath);
  toast.success(`已复制路径：${fileBasename(filePath)}`);
}

/** Color-coded file-type micro badge matching PowerTools / IDE file icons */
function FileTypeGlyph({ path }: { path: string }) {
  const ext = fileBasename(path).split('.').pop()?.toLowerCase() || '';
  if (ext === 'css' || ext === 'scss') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center font-mono text-[10px] font-bold"
        style={{ color: '#2563eb' }}
      >
        {'{}'}
      </span>
    );
  }
  if (ext === 'json') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] font-mono text-[8.5px] font-bold"
        style={{ color: '#0d9488', backgroundColor: 'rgba(13,148,136,0.12)' }}
      >
        JS
      </span>
    );
  }
  if (ext === 'ts' || ext === 'tsx') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] font-mono text-[8.5px] font-bold"
        style={{ color: '#2563eb', backgroundColor: 'rgba(37,99,235,0.12)' }}
      >
        TS
      </span>
    );
  }
  if (ext === 'js' || ext === 'jsx' || ext === 'mjs' || ext === 'cjs') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] font-mono text-[8.5px] font-bold"
        style={{ color: '#d97706', backgroundColor: 'rgba(217,119,6,0.12)' }}
      >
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
          opacity={active ? 0.52 + (i % 5) * 0.1 : 0.34 + (i % 4) * 0.12}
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
    <motion.section
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={FRAMER_LAYOUT_TRANSITION}
      className="overflow-hidden border-t py-1.5"
      style={{ borderColor: 'var(--divider)' }}
    >
      <div className="px-1.5">
        <button
          type="button"
          onClick={onToggle}
          className="group/ovsec flex w-full items-center justify-between gap-1.5 rounded-md px-1.5 py-1 text-left transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <span
              className="text-[12px] font-medium transition-colors duration-150 group-hover/ovsec:text-[var(--foreground)]"
              style={{ color: 'var(--muted-foreground)' }}
            >
              {title}
            </span>
            {typeof count === 'number' && count > 0 && (
              <span
                className="inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-[1px] font-mono text-[10.5px] font-semibold tabular-nums transition-colors duration-150"
                style={{
                  backgroundColor: highlightBadge ? 'var(--user-bubble-bg)' : 'var(--elevated)',
                  color: highlightBadge ? 'var(--primary)' : 'var(--muted-foreground)',
                }}
              >
                {count}
              </span>
            )}
          </span>
          <span
            className="opacity-0 transition-opacity duration-150 group-hover/ovsec:opacity-100"
            style={{ color: 'var(--muted-foreground)' }}
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && children && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={FRAMER_LAYOUT_TRANSITION}
            className="overflow-hidden"
          >
            <div className="mt-1 space-y-0.5 px-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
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
    setWorkStatusOpen,
    toggleContextPanel,
    openSettings,
    toggleWorkStatusExpanded,
    toggleWorkStatusSectionHidden,
  } = useChamberStore();

  const [menuOpen, setMenuOpen] = useState(false);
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
          if (msg.role === 'user') {
            const cmdMatches = b.text.matchAll(/(?:^|\s)\/([a-zA-Z0-9_-]+)/g);
            for (const m of cmdMatches) {
              const name = m[1];
              if (knownCmds.size === 0 || knownCmds.has(name.toLowerCase())) {
                skillSet.add(name);
              }
            }
          }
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

  const sectionCounts: Record<WorkStatusSectionId, number> = {
    pull_requests: 0,
    subagents: overview.subagentTools.length,
    side_chats: 0,
    background_tasks: overview.bgTaskTools.length,
    goals: overview.latestPlan?.entries.length || 0,
    docs: overview.docs.length,
    artifacts: overview.artifacts.length,
    links: overview.links.length,
    modified_files: overview.modifiedFiles.length,
    uploaded_files: overview.uploadedFiles.length,
    skills_used: overview.skillsUsed.length,
    task_progress: overview.allTools.length,
  };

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
          aria-label="概览悬浮卡片"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 280, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={FRAMER_LAYOUT_TRANSITION}
          className="flex shrink-0 self-start overflow-visible py-2.5 pr-2.5 pl-1 select-none"
          style={{ maxHeight: '100%' }}
        >
          {/* Auto-height floating card that hugs content dynamically and squeezes Chat */}
          <div
            className="oc-floating relative flex max-h-[calc(100vh-4.5rem)] w-[268px] shrink-0 flex-col rounded-[12px] border backdrop-blur-md transition-shadow duration-200"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--popover) 96%, transparent)',
              borderColor: 'var(--oc-edge)',
            }}
          >
            {/* Card Header: 概览 + ⋮ 自定义显示项 + × 关闭 */}
            <div className="flex h-9 shrink-0 items-center justify-between px-3 pt-0.5">
              <span className="text-[12px] font-medium" style={{ color: 'var(--muted-foreground)' }}>
                概览
              </span>

              <div className="flex items-center gap-0.5" ref={menuRef}>
                <div className="relative">
                  <button
                    type="button"
                    aria-label="自定义显示项"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((v) => !v)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md transition-all duration-150 hover:bg-[var(--interactive-hover)] hover:text-[var(--foreground)]"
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
                        className="oc-floating absolute top-7 right-0 z-50 w-48 rounded-xl border py-1.5 text-[12.5px]"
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
                            const count = sectionCounts[sec.id];
                            return (
                              <button
                                key={sec.id}
                                type="button"
                                role="menuitemcheckbox"
                                aria-checked={visible}
                                onClick={() => void toggleWorkStatusSectionHidden(sec.id)}
                                className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                                style={{ color: 'var(--foreground)' }}
                              >
                                <span className="flex min-w-0 items-center gap-1.5 truncate">
                                  <span className="truncate">{sec.label}</span>
                                  {count > 0 && (
                                    <span
                                      className="rounded-full px-1.5 font-mono text-[10px] tabular-nums"
                                      style={{ backgroundColor: 'var(--elevated)', color: 'var(--muted-foreground)' }}
                                    >
                                      {count}
                                    </span>
                                  )}
                                </span>
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 transition-opacity duration-150"
                                  style={{
                                    color: 'var(--primary)',
                                    opacity: visible ? 1 : 0,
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

                <button
                  type="button"
                  onClick={() => setWorkStatusOpen(false)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md transition-all duration-150 hover:bg-[var(--interactive-hover)] hover:text-[var(--foreground)]"
                  style={{ color: 'var(--muted-foreground)' }}
                  title="收起概览悬浮卡片 (Ctrl+J)"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Auto-sizing Content Body (scrolls only when exceeding viewport height) */}
            <div className="oc-hide-scrollbar overflow-y-auto pb-2">
              {/* Persistent Top Quick Navigation: 审查 / 文件 / 终端 / 插件 */}
              <div className="space-y-0.5 px-1.5 pb-1.5">
                {quickNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className="group/qnav flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] font-medium transition-all duration-150 hover:bg-[var(--interactive-hover)]"
                      style={{
                        backgroundColor: item.active ? 'var(--user-bubble-bg)' : undefined,
                        color: item.active ? 'var(--primary)' : 'var(--foreground)',
                      }}
                    >
                      <Icon
                        className="h-4 w-4 shrink-0 transition-colors duration-150 group-hover/qnav:text-[var(--primary)]"
                        style={{ color: item.active ? 'var(--primary)' : 'var(--muted-foreground)' }}
                      />
                      <span className="transition-transform duration-150 group-hover/qnav:translate-x-[1px]">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Sections: mounted ONLY when content exists (有内容常驻，无内容按需动态载入) */}
              <AnimatePresence initial={false}>
                {/* 子智能体 */}
                {!hiddenSet.has('subagents') && overview.subagentTools.length > 0 && (
                  <OverviewSection
                    key="subagents"
                    title="子智能体"
                    count={overview.subagentTools.length}
                    expanded={isExpanded('subagents', true)}
                    onToggle={() => toggleSection('subagents', true)}
                  >
                    {overview.subagentTools.map((tc) => (
                      <div
                        key={tc.toolCallId}
                        className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[12.5px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                      >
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
                    ))}
                  </OverviewSection>
                )}

                {/* 后台任务 */}
                {!hiddenSet.has('background_tasks') && overview.bgTaskTools.length > 0 && (
                  <OverviewSection
                    key="background_tasks"
                    title="后台任务"
                    count={overview.bgTaskTools.length}
                    expanded={isExpanded('background_tasks', false)}
                    onToggle={() => toggleSection('background_tasks', false)}
                  >
                    {overview.bgTaskTools.slice(-8).reverse().map((tc) => (
                      <div
                        key={tc.toolCallId}
                        className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1 text-[12px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                        title={tc.title}
                      >
                        <span className="min-w-0 flex-1 truncate" style={{ color: 'var(--fg-secondary)' }}>
                          {tc.title}
                        </span>
                        <span
                          className="shrink-0 font-mono text-[11px] tabular-nums"
                          style={{ color: 'var(--muted-foreground)' }}
                        >
                          {tc.startedAt && tc.endedAt ? formatShortDuration(tc.endedAt - tc.startedAt) : tc.status}
                        </span>
                      </div>
                    ))}
                  </OverviewSection>
                )}

                {/* 目标 (ACP Plan) */}
                {!hiddenSet.has('goals') && overview.latestPlan && overview.latestPlan.entries.length > 0 && (
                  <OverviewSection
                    key="goals"
                    title="目标"
                    count={overview.latestPlan.entries.length}
                    expanded={isExpanded('goals', true)}
                    onToggle={() => toggleSection('goals', true)}
                  >
                    {overview.latestPlan.entries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 rounded-md px-1.5 py-1 text-[12.5px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                      >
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
                    ))}
                  </OverviewSection>
                )}

                {/* 文档 */}
                {!hiddenSet.has('docs') && overview.docs.length > 0 && (
                  <OverviewSection
                    key="docs"
                    title="文档"
                    count={overview.docs.length}
                    expanded={isExpanded('docs', true)}
                    onToggle={() => toggleSection('docs', true)}
                  >
                    {overview.docs.map((doc) => (
                      <button
                        key={doc.path}
                        type="button"
                        onClick={() => handleFileRowClick(doc.path)}
                        className="group/row flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[12.5px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                        title={doc.path}
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                        <span className="min-w-0 flex-1 truncate font-medium" style={{ color: 'var(--foreground)' }}>
                          {fileBasename(doc.path)}
                        </span>
                        <FolderOpen
                          className="h-3 w-3 shrink-0 opacity-0 transition-opacity duration-150 group-hover/row:opacity-75"
                          style={{ color: 'var(--muted-foreground)' }}
                        />
                      </button>
                    ))}
                  </OverviewSection>
                )}

                {/* 产物 */}
                {!hiddenSet.has('artifacts') && overview.artifacts.length > 0 && (
                  <OverviewSection
                    key="artifacts"
                    title="产物"
                    count={overview.artifacts.length}
                    expanded={isExpanded('artifacts', true)}
                    onToggle={() => toggleSection('artifacts', true)}
                  >
                    {overview.artifacts.map((art) => {
                      const isWalk = /walkthrough/i.test(art.path);
                      return (
                        <button
                          key={art.path}
                          type="button"
                          onClick={() => handleFileRowClick(art.path)}
                          className="group/row flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[13px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                          title={art.path}
                        >
                          {isWalk ? (
                            <BookOpen className="h-3.5 w-3.5 shrink-0 transition-colors group-hover/row:text-[var(--primary)]" style={{ color: 'var(--muted-foreground)' }} />
                          ) : (
                            <FileText className="h-3.5 w-3.5 shrink-0 transition-colors group-hover/row:text-[var(--primary)]" style={{ color: 'var(--muted-foreground)' }} />
                          )}
                          <span className="min-w-0 flex-1 truncate font-medium" style={{ color: 'var(--foreground)' }}>
                            {prettyArtifactTitle(art.path)}
                          </span>
                          <FolderOpen
                            className="h-3 w-3 shrink-0 opacity-0 transition-opacity duration-150 group-hover/row:opacity-75"
                            style={{ color: 'var(--muted-foreground)' }}
                          />
                        </button>
                      );
                    })}
                  </OverviewSection>
                )}

                {/* 链接 */}
                {!hiddenSet.has('links') && overview.links.length > 0 && (
                  <OverviewSection
                    key="links"
                    title="链接"
                    count={overview.links.length}
                    expanded={isExpanded('links', true)}
                    onToggle={() => toggleSection('links', true)}
                  >
                    {overview.links.map((url) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => {
                          if (window.antiChamberDesktop?.openExternal) {
                            e.preventDefault();
                            void window.antiChamberDesktop.openExternal(url);
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[12px] transition-colors duration-150 hover:bg-[var(--interactive-hover)] hover:underline"
                        style={{ color: 'var(--primary)' }}
                        title={url}
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">{url.replace(/^https?:\/\//, '')}</span>
                      </a>
                    ))}
                  </OverviewSection>
                )}

                {/* 已修改文件 */}
                {!hiddenSet.has('modified_files') && overview.modifiedFiles.length > 0 && (
                  <OverviewSection
                    key="modified_files"
                    title="已修改文件"
                    count={overview.modifiedFiles.length}
                    expanded={isExpanded('modified_files', true)}
                    onToggle={() => toggleSection('modified_files', true)}
                  >
                    {visibleFiles.map((f) => (
                      <button
                        key={f.path}
                        type="button"
                        onClick={() => handleFileRowClick(f.path)}
                        className="group/row flex w-full items-baseline gap-1.5 rounded-md px-1.5 py-1 text-left text-[12.5px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                        title={`${f.path}（点击定位/复制路径）`}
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
                      </button>
                    ))}

                    {overview.modifiedFiles.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllFiles((v) => !v)}
                        className="mt-0.5 rounded-md px-1.5 py-1 text-[12px] font-medium transition-colors duration-150 hover:bg-[var(--interactive-hover)] hover:text-[var(--foreground)]"
                        style={{ color: 'var(--muted-foreground)' }}
                      >
                        {showAllFiles ? '收起列表' : `查看全部 (${overview.modifiedFiles.length})`}
                      </button>
                    )}
                  </OverviewSection>
                )}

                {/* 上传文件 */}
                {!hiddenSet.has('uploaded_files') && overview.uploadedFiles.length > 0 && (
                  <OverviewSection
                    key="uploaded_files"
                    title="上传文件"
                    count={overview.uploadedFiles.length}
                    expanded={isExpanded('uploaded_files', true)}
                    onToggle={() => toggleSection('uploaded_files', true)}
                  >
                    {overview.uploadedFiles.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[12.5px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                      >
                        {att.kind === 'image' ? (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                        )}
                        <span className="truncate" style={{ color: 'var(--foreground)' }}>
                          {att.name}
                        </span>
                      </div>
                    ))}
                  </OverviewSection>
                )}

                {/* Skills Used */}
                {!hiddenSet.has('skills_used') && overview.skillsUsed.length > 0 && (
                  <OverviewSection
                    key="skills_used"
                    title="Skills Used"
                    count={overview.skillsUsed.length}
                    expanded={isExpanded('skills_used', true)}
                    onToggle={() => toggleSection('skills_used', true)}
                  >
                    {overview.skillsUsed.map((skill) => (
                      <div
                        key={skill}
                        className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[13px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                        <span className="truncate font-medium" style={{ color: 'var(--foreground)' }}>
                          {skill}
                        </span>
                      </div>
                    ))}
                  </OverviewSection>
                )}
              </AnimatePresence>

              {/* Persistent 任务进度 (always present unless manually hidden in 自定义显示项) */}
              {!hiddenSet.has('task_progress') && (
                <OverviewSection
                  title="任务进度"
                  count={overview.allTools.length}
                  highlightBadge
                  expanded={isExpanded('task_progress', true)}
                  onToggle={() => toggleSection('task_progress', true)}
                >
                  <div className="flex items-center gap-2.5 rounded-md px-1.5 py-1 transition-colors duration-150 hover:bg-[var(--interactive-hover)]">
                    <StatusParticleOrb active={Boolean(session?.busy)} warning={overview.needsPermission} />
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
                          <span
                            className="font-mono text-[10px] tabular-nums"
                            style={{ color: 'var(--muted-foreground)' }}
                          >
                            {Math.round((session.contextUsage.used / session.contextUsage.size) * 100)}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {recentTimelineTools.length > 0 ? (
                    <div
                      className="relative mt-1.5 ml-3 space-y-0.5 border-l pl-3"
                      style={{ borderColor: 'var(--divider)' }}
                    >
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
                          <div
                            key={tc.toolCallId}
                            className="relative flex items-center justify-between gap-2 rounded-md px-1.5 py-1 text-[12px] transition-colors duration-150 hover:bg-[var(--interactive-hover)]"
                          >
                            <span
                              className={`absolute -left-[16px] h-[7px] w-[7px] rounded-full ${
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
                    <div className="px-1.5 pt-0.5 font-mono text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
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
