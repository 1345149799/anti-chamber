import { useMemo, useRef, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Archive,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  FolderKanban,
  FolderPlus,
  GripVertical,
  MessageSquare,
  Monitor,
  Moon,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { FRAMER_LAYOUT_TRANSITION } from '../lib/motion/springs';
import {
  BUILTIN_SECTION_LABELS,
  DEFAULT_SIDEBAR_SECTIONS,
  matchesCustomSection,
} from '../lib/sidebarSections';
import { useChamberStore } from '../store/useChamberStore';
import type { ChatSession, SidebarSectionEntry, ThemeMode } from '../types';
import { SessionRow } from './sidebar/SessionRow';

function sectionKey(entry: SidebarSectionEntry): string {
  return entry.kind === 'builtin' ? `builtin:${entry.id}` : `custom:${entry.id}`;
}

interface SortableSectionWrapperProps {
  id: string;
  title: string;
  count?: number;
  icon: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

function SortableSectionWrapper({
  id,
  title,
  count,
  icon,
  collapsed,
  onToggleCollapse,
  actions,
  children,
}: SortableSectionWrapperProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="space-y-0.5">
      <div className="group/sec flex h-7 items-center gap-1 rounded-md px-1 hover:bg-[var(--interactive-hover)]">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab opacity-0 transition-opacity group-hover/sec:opacity-60 hover:!opacity-100 active:cursor-grabbing"
          style={{ color: 'var(--muted-foreground)' }}
          title="拖拽调整分组顺序"
        >
          <GripVertical className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
            <span className="transition-opacity group-hover/sec:opacity-0" style={{ color: 'var(--muted-foreground)' }}>
              {icon}
            </span>
            <span
              className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover/sec:opacity-100"
              style={{ color: 'var(--muted-foreground)' }}
            >
              {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </span>
          </span>
          <span className="oc-group-label truncate text-[13px] font-semibold tracking-tight">{title}</span>
          {typeof count === 'number' && count > 0 && (
            <span
              className="rounded px-1 font-mono text-[11px] tabular-nums"
              style={{ color: 'var(--muted-foreground)' }}
            >
              {count}
            </span>
          )}
        </button>

        {actions && <div className="flex shrink-0 items-center gap-0.5">{actions}</div>}
      </div>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={FRAMER_LAYOUT_TRANSITION}
            className="overflow-hidden pl-1"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Sidebar() {
  const {
    status,
    settings,
    sessions,
    activeWorkspacePath,
    pendingPermissions,
    collapsedSections,
    showArchived,
    toggleSectionCollapsed,
    setShowArchived,
    setActiveWorkspacePath,
    toggleContextPanel,
    startNewDraft,
    addWorkspace,
    updateWorkspace,
    removeWorkspace,
    reorderSidebarSections,
    openSectionModal,
    openSettings,
    setCommandPaletteOpen,
    setThemeMode,
    updateSettings,
  } = useChamberStore();

  const [query, setQuery] = useState('');
  const [addingWs, setAddingWs] = useState(false);
  const [newWsPath, setNewWsPath] = useState('');
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const draggingWidth = useRef(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const sections = settings?.sidebarSections?.length
    ? settings.sidebarSections
    : DEFAULT_SIDEBAR_SECTIONS;

  const workspaces = settings?.workspaces || [];
  const sidebarWidth = liveWidth ?? settings?.sidebarWidth ?? 272;

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      const hasContent =
        s.busy || s.messages.some((m) => m.role === 'user' || m.blocks.length > 0 || Boolean(m.error));
      if (!hasContent) return false;
      if (!showArchived && s.archived) return false;
      if (q && !s.title.toLowerCase().includes(q) && !s.cwd.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sessions, query, showArchived]);

  // Compute claimed sessions from custom sections in order (just like OpenChamber)
  const sectionMatches = useMemo(() => {
    const claimed = new Set<string>();
    const map = new Map<string, ChatSession[]>();

    for (const entry of sections) {
      const key = sectionKey(entry);
      if (entry.kind === 'custom') {
        const matched = filteredSessions.filter(
          (s) => !claimed.has(s.id) && matchesCustomSection(s, entry, workspaces, pendingPermissions)
        );
        if (entry.claims) {
          matched.forEach((s) => claimed.add(s.id));
        }
        map.set(key, matched);
      } else if (entry.id === 'pinned') {
        map.set(
          key,
          filteredSessions.filter((s) => !claimed.has(s.id) && Boolean(s.pinned))
        );
      } else if (entry.id === 'work') {
        map.set(
          key,
          filteredSessions.filter(
            (s) => s.busy || pendingPermissions.some((p) => p.sessionId === s.id)
          )
        );
      } else if (entry.id === 'chats') {
        map.set(
          key,
          filteredSessions.filter((s) => !claimed.has(s.id))
        );
      }
    }
    return map;
  }, [sections, filteredSessions, workspaces, pendingPermissions]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = sections.findIndex((s) => sectionKey(s) === active.id);
    const newIdx = sections.findIndex((s) => sectionKey(s) === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    void reorderSidebarSections(arrayMove(sections, oldIdx, newIdx));
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    draggingWidth.current = true;
    const startX = e.clientX;
    const startW = sidebarWidth;

    const onMove = (ev: MouseEvent) => {
      if (!draggingWidth.current) return;
      const next = Math.max(220, Math.min(400, Math.round(startW + ev.clientX - startX)));
      setLiveWidth(next);
    };

    const onUp = (ev: MouseEvent) => {
      draggingWidth.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const finalW = Math.max(220, Math.min(400, Math.round(startW + ev.clientX - startX)));
      setLiveWidth(null);
      void updateSettings({ sidebarWidth: finalW });
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const statusDotColor =
    status.state === 'connected'
      ? 'var(--status-success)'
      : status.state === 'starting'
        ? 'var(--status-warning)'
        : status.state === 'error'
          ? 'var(--status-error)'
          : 'var(--muted-foreground)';

  const themeMode: ThemeMode = settings?.themeMode || 'system';
  const cycleTheme = () => {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    setThemeMode(order[(order.indexOf(themeMode) + 1) % order.length]);
  };

  const handleAddWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsPath.trim()) return;
    await addWorkspace(newWsPath.trim());
    setNewWsPath('');
    setAddingWs(false);
  };

  const archivedCount = sessions.filter((s) => s.archived).length;

  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: sidebarWidth, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={FRAMER_LAYOUT_TRANSITION}
      className="relative flex h-full shrink-0 flex-col border-r select-none overflow-hidden"
      style={{
        backgroundColor: 'var(--sidebar)',
        borderColor: 'var(--divider)',
      }}
    >
      {/* SidebarTopBar */}
      <div
        className="flex h-11 shrink-0 items-center justify-between border-b px-3"
        style={{ borderColor: 'var(--divider)' }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: statusDotColor }}
            title={`ACP: ${status.state}`}
          />
          <span className="truncate text-[13.5px] font-semibold tracking-tight" style={{ color: 'var(--foreground)' }}>
            Anti-Chamber
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => openSectionModal(null)}
            className="rounded-md p-1.5 transition-colors hover:bg-[var(--interactive-hover)]"
            style={{ color: 'var(--muted-foreground)' }}
            title="新建自定义侧栏分组"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => startNewDraft()}
            className="oc-btn-surface inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--background)',
              color: 'var(--primary)',
            }}
            title="新建对话（发消息后才会出现在列表）"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>新建</span>
          </button>
        </div>
      </div>

      {/* Search & quick filter */}
      <div className="flex items-center gap-1.5 px-2.5 pt-2.5 pb-1.5">
        <div
          className="flex flex-1 items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors focus-within:border-[var(--primary)]"
          style={{
            backgroundColor: 'var(--background)',
            borderColor: 'var(--oc-edge)',
          }}
        >
          <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="过滤会话…"
            className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--muted-foreground)]"
            style={{ color: 'var(--foreground)' }}
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="shrink-0 rounded border px-1 py-0.2 text-[10px]"
            style={{
              borderColor: 'var(--divider)',
              color: 'var(--muted-foreground)',
            }}
            title="打开全局命令面板 (Ctrl+K)"
          >
            ⌘K
          </button>
        </div>

        {archivedCount > 0 && (
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className="rounded-md border p-1.5 transition-colors"
            style={{
              borderColor: showArchived ? 'var(--primary)' : 'var(--divider)',
              backgroundColor: showArchived ? 'var(--user-bubble-bg)' : 'transparent',
              color: showArchived ? 'var(--primary)' : 'var(--muted-foreground)',
            }}
            title={showArchived ? '隐藏已归档会话' : `显示已归档会话 (${archivedCount})`}
          >
            <Archive className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Sortable Multi-Function Sections */}
      <div className="flex-1 space-y-3 overflow-y-auto px-2 py-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sections.map(sectionKey)} strategy={verticalListSortingStrategy}>
            {sections.map((entry) => {
              const key = sectionKey(entry);
              if (settings?.hiddenSidebarSections?.includes(key)) return null;
              const collapsed = Boolean(collapsedSections[key]);

              if (entry.kind === 'custom') {
                const list = sectionMatches.get(key) || [];
                if (entry.hideWhenEmpty && list.length === 0) return null;
                return (
                  <SortableSectionWrapper
                    key={key}
                    id={key}
                    title={entry.name}
                    count={list.length}
                    icon={<Sparkles className="h-3.5 w-3.5" />}
                    collapsed={collapsed}
                    onToggleCollapse={() => toggleSectionCollapsed(key)}
                    actions={
                      <button
                        type="button"
                        onClick={() => openSectionModal(entry)}
                        className="rounded p-1 opacity-0 transition-opacity hover:bg-[var(--interactive-hover)] group-hover/sec:opacity-100"
                        style={{ color: 'var(--muted-foreground)' }}
                        title="编辑分组条件"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    }
                  >
                    {list.length === 0 ? (
                      <div className="px-2 py-1.5 text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                        暂无匹配会话
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {list.map((s) => (
                          <SessionRow key={s.id} session={s} compact />
                        ))}
                      </div>
                    )}
                  </SortableSectionWrapper>
                );
              }

              if (entry.id === 'pages') {
                return (
                  <SortableSectionWrapper
                    key={key}
                    id={key}
                    title={BUILTIN_SECTION_LABELS.pages}
                    icon={<BookOpen className="h-3.5 w-3.5" />}
                    collapsed={collapsed}
                    onToggleCollapse={() => toggleSectionCollapsed(key)}
                  >
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleContextPanel('pages')}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-[var(--interactive-hover)]"
                        style={{ color: 'var(--fg-secondary)' }}
                      >
                        <BookOpen className="h-3.5 w-3.5 opacity-70" />
                        <span className="truncate">项目知识库（Pages）</span>
                        <span
                          className="ml-auto rounded px-1 text-[10px]"
                          style={{ backgroundColor: 'var(--elevated)', color: 'var(--muted-foreground)' }}
                        >
                          占位
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toast.info('Walkthrough 引导视图将在后续版本接入')}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-[var(--interactive-hover)]"
                        style={{ color: 'var(--fg-secondary)' }}
                      >
                        <Compass className="h-3.5 w-3.5 opacity-70" />
                        <span className="truncate">快速上手（Walkthrough）</span>
                      </button>
                    </div>
                  </SortableSectionWrapper>
                );
              }

              if (entry.id === 'pinned') {
                const list = sectionMatches.get(key) || [];
                if (list.length === 0) return null;
                return (
                  <SortableSectionWrapper
                    key={key}
                    id={key}
                    title={BUILTIN_SECTION_LABELS.pinned}
                    count={list.length}
                    icon={<Pin className="h-3.5 w-3.5" />}
                    collapsed={collapsed}
                    onToggleCollapse={() => toggleSectionCollapsed(key)}
                  >
                    <div className="space-y-0.5">
                      {list.map((s) => (
                        <SessionRow key={s.id} session={s} compact />
                      ))}
                    </div>
                  </SortableSectionWrapper>
                );
              }

              if (entry.id === 'work') {
                const list = sectionMatches.get(key) || [];
                if (list.length === 0) return null;
                return (
                  <SortableSectionWrapper
                    key={key}
                    id={key}
                    title={BUILTIN_SECTION_LABELS.work}
                    count={list.length}
                    icon={<Activity className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />}
                    collapsed={collapsed}
                    onToggleCollapse={() => toggleSectionCollapsed(key)}
                  >
                    <div className="space-y-0.5">
                      {list.map((s) => (
                        <SessionRow key={s.id} session={s} compact />
                      ))}
                    </div>
                  </SortableSectionWrapper>
                );
              }

              if (entry.id === 'chats') {
                const list = sectionMatches.get(key) || [];
                return (
                  <SortableSectionWrapper
                    key={key}
                    id={key}
                    title={BUILTIN_SECTION_LABELS.chats}
                    count={list.length}
                    icon={<MessageSquare className="h-3.5 w-3.5" />}
                    collapsed={collapsed}
                    onToggleCollapse={() => toggleSectionCollapsed(key)}
                  >
                    {list.length === 0 ? (
                      <div className="px-2 py-2 text-[11.5px]" style={{ color: 'var(--muted-foreground)' }}>
                        暂无对话，点击右上角「新建」开始
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {list.map((s) => (
                          <SessionRow key={s.id} session={s} />
                        ))}
                      </div>
                    )}
                  </SortableSectionWrapper>
                );
              }

              // projects builtin
              return (
                <SortableSectionWrapper
                  key={key}
                  id={key}
                  title={BUILTIN_SECTION_LABELS.projects}
                  count={workspaces.length}
                  icon={<FolderKanban className="h-3.5 w-3.5" />}
                  collapsed={collapsed}
                  onToggleCollapse={() => toggleSectionCollapsed(key)}
                  actions={
                    <button
                      type="button"
                      onClick={() => setAddingWs((v) => !v)}
                      className="rounded p-1 transition-colors hover:bg-[var(--interactive-hover)]"
                      style={{ color: 'var(--muted-foreground)' }}
                      title="添加项目目录"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                    </button>
                  }
                >
                  {addingWs && (
                    <form onSubmit={handleAddWorkspace} className="mb-1.5 px-1">
                      <input
                        type="text"
                        value={newWsPath}
                        onChange={(e) => setNewWsPath(e.target.value)}
                        placeholder="输入本地目录路径，回车添加"
                        autoFocus
                        className="w-full rounded-md border px-2 py-1 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--background)',
                          borderColor: 'var(--primary)',
                          color: 'var(--foreground)',
                        }}
                      />
                    </form>
                  )}

                  <div className="space-y-1">
                    {workspaces.map((ws) => {
                      const selected = activeWorkspacePath?.toLowerCase() === ws.path.toLowerCase();
                      const wsSessions = filteredSessions.filter(
                        (s) => s.cwd.toLowerCase() === ws.path.toLowerCase()
                      );
                      const isCollapsed = Boolean(ws.sidebarCollapsed);

                      return (
                        <div key={ws.id} className="space-y-0.5">
                          <div
                            role="button"
                            tabIndex={0}
                            aria-expanded={!isCollapsed}
                            onClick={() => {
                              setActiveWorkspacePath(ws.path);
                              void updateWorkspace(ws.id, { sidebarCollapsed: !isCollapsed });
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setActiveWorkspacePath(ws.path);
                                void updateWorkspace(ws.id, { sidebarCollapsed: !isCollapsed });
                              }
                            }}
                            className="group/ws flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors hover:bg-[var(--interactive-hover)]"
                            style={{
                              backgroundColor: selected ? 'var(--interactive-active)' : undefined,
                            }}
                            title={`${ws.path}（点击整行展开/折叠）`}
                          >
                            <span
                              className="inline-flex shrink-0 p-0.5"
                              style={{ color: 'var(--muted-foreground)' }}
                            >
                              {isCollapsed ? (
                                <ChevronRight className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                            </span>
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: ws.color }}
                            />
                            <span
                              className="min-w-0 flex-1 truncate text-[13px] font-medium"
                              style={{ color: selected ? 'var(--foreground)' : 'var(--fg-secondary)' }}
                            >
                              {ws.name}
                            </span>

                            <div
                              className="hidden shrink-0 items-center gap-0.5 group-hover/ws:flex"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => startNewDraft(ws.path)}
                                className="rounded p-0.5 hover:bg-[var(--interactive-active)]"
                                style={{ color: 'var(--primary)' }}
                                title="在此目录新建会话"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                              {workspaces.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => void removeWorkspace(ws.id)}
                                  className="rounded p-0.5 hover:bg-[var(--interactive-active)]"
                                  style={{ color: 'var(--muted-foreground)' }}
                                  title="移除项目"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          <AnimatePresence initial={false}>
                            {!isCollapsed && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={FRAMER_LAYOUT_TRANSITION}
                                className="overflow-hidden"
                              >
                                {wsSessions.length > 0 ? (
                                  <div
                                    className="ml-3.5 space-y-0.5 border-l pl-1.5"
                                    style={{ borderColor: 'var(--divider)' }}
                                  >
                                    {wsSessions.slice(0, 8).map((s) => (
                                      <SessionRow key={s.id} session={s} compact />
                                    ))}
                                  </div>
                                ) : (
                                  <div
                                    className="ml-5 py-1 text-[11.5px]"
                                    style={{ color: 'var(--muted-foreground)' }}
                                  >
                                    暂无会话
                                  </div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </SortableSectionWrapper>
              );
            })}
          </SortableContext>
        </DndContext>
      </div>

      {/* Footer */}
      <div
        className="flex shrink-0 items-center justify-between border-t px-2.5 py-2 text-xs"
        style={{ borderColor: 'var(--divider)' }}
      >
        <button
          type="button"
          onClick={cycleTheme}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-[var(--interactive-hover)]"
          style={{ color: 'var(--muted-foreground)' }}
          title="切换主题模式（自动 / 浅色 / 深色）"
        >
          {themeMode === 'dark' ? (
            <Moon className="h-3.5 w-3.5" />
          ) : themeMode === 'light' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Monitor className="h-3.5 w-3.5" />
          )}
          <span>{themeMode === 'dark' ? '深色' : themeMode === 'light' ? '浅色' : '自动'}</span>
        </button>

        <button
          type="button"
          onClick={() => openSettings('appearance')}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-[var(--interactive-hover)]"
          style={{ color: 'var(--muted-foreground)' }}
          title="打开设置"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>设置</span>
        </button>
      </div>

      {/* Drag-to-resize handle */}
      <div
        onMouseDown={handleResizeStart}
        className="absolute inset-y-0 right-0 w-1 cursor-col-resize transition-colors hover:bg-[var(--primary-muted)]"
        title="拖拽调整侧栏宽度"
      />
    </motion.aside>
  );
}
