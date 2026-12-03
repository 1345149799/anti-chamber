// Docked resizable side-by-side context panel strip (squeezes Chat, never replaces it)

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  FolderTree,
  GitBranch,
  GitCompareArrows,
  Globe,
  Terminal,
  X,
} from 'lucide-react';
import { FRAMER_LAYOUT_TRANSITION } from '../../lib/motion/springs';
import { useChamberStore } from '../../store/useChamberStore';
import type { ContextPanelKind } from '../../types';

const PANEL_META: Record<
  ContextPanelKind,
  {
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
    hint: string;
  }
> = {
  files: {
    title: '文件树 (Files)',
    subtitle: '与对话并排展示工作区目录与代码预览',
    icon: FolderTree,
    hint: '当前为并排条状占位面板，输入框 @文件 补全已直接联通本机目录检索；完整文件树与代码预览待后续指令点亮。',
  },
  diff: {
    title: 'Git 变更 (Diff)',
    subtitle: '与对话并排审阅文件改动与分栏对比',
    icon: GitCompareArrows,
    hint: '当前为并排条状占位面板，工具调用内的实时 Diff 已可在对话流展开查看；完整 Git 变更面板待后续指令点亮。',
  },
  terminal: {
    title: '内置终端 (Terminal)',
    subtitle: '与对话并排运行本地 Shell 终端',
    icon: Terminal,
    hint: '当前为并排条状占位面板，待后续接入 node-pty + xterm.js 后即可直接交互。',
  },
  worktrees: {
    title: 'Worktrees',
    subtitle: '管理多分支并行 Worktree 工作副本',
    icon: GitBranch,
    hint: '当前为并排条状占位面板，待后续指令接入本地 git worktree 管理。',
  },
  browser: {
    title: '预览窗格 (Browser)',
    subtitle: '并排预览本地开发服务与交互页面',
    icon: Globe,
    hint: '当前为并排条状占位面板，待后续指令接入内嵌预览窗格。',
  },
  pages: {
    title: '项目知识库 (Pages)',
    subtitle: '并排查看项目文档与 Agent 渲染页',
    icon: BookOpen,
    hint: '当前为并排条状占位面板，后续可通过本地 MCP Server 赋能 Antigravity 读写知识页。',
  },
};

export function ContextPanelPane() {
  const {
    activeContextPanel,
    contextPanelWidth,
    activeWorkspacePath,
    closeContextPanel,
    setContextPanelWidth,
  } = useChamberStore();

  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const dragging = useRef(false);

  const width = liveWidth ?? contextPanelWidth;

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    const startX = e.clientX;
    const startW = width;

    const onMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      const next = Math.max(260, Math.min(640, Math.round(startW - (ev.clientX - startX))));
      setLiveWidth(next);
    };
    const onUp = (ev: MouseEvent) => {
      dragging.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const finalW = Math.max(260, Math.min(640, Math.round(startW - (ev.clientX - startX))));
      setLiveWidth(null);
      setContextPanelWidth(finalW);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <AnimatePresence initial={false}>
      {activeContextPanel && (
        <motion.section
          key="context-panel-strip"
          aria-label={PANEL_META[activeContextPanel].title}
          initial={{ width: 0, opacity: 0 }}
          animate={{ width, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={FRAMER_LAYOUT_TRANSITION}
          className="relative flex h-full shrink-0 flex-col overflow-hidden border-l select-none"
          style={{
            backgroundColor: 'var(--sidebar)',
            borderColor: 'var(--divider)',
          }}
        >
          {/* Left-edge drag-to-resize handle */}
          <div
            onMouseDown={handleResizeStart}
            className="absolute inset-y-0 left-0 z-20 w-1 cursor-col-resize transition-colors hover:bg-[var(--primary-muted)]"
            title="拖拽调整分栏宽度"
          />

          {/* Strip Header */}
          <div
            className="flex h-10 shrink-0 items-center justify-between border-b px-3"
            style={{ borderColor: 'var(--divider)' }}
          >
            <div className="flex min-w-0 items-center gap-2">
              {(() => {
                const Icon = PANEL_META[activeContextPanel].icon;
                return <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />;
              })()}
              <span className="truncate text-[13px] font-semibold" style={{ color: 'var(--foreground)' }}>
                {PANEL_META[activeContextPanel].title}
              </span>
              <span
                className="shrink-0 rounded px-1.5 py-0.5 text-[10px]"
                style={{ backgroundColor: 'var(--user-bubble-bg)', color: 'var(--primary)' }}
              >
                占位
              </span>
            </div>

            <button
              type="button"
              onClick={closeContextPanel}
              className="rounded-md p-1 transition-colors hover:bg-[var(--interactive-hover)]"
              style={{ color: 'var(--muted-foreground)' }}
              title="收起此分栏"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Strip Body */}
          <div className="flex flex-1 flex-col justify-center p-5 text-xs">
            <div
              className="oc-panel-edge rounded-[10px] border p-4 space-y-2.5"
              style={{
                backgroundColor: 'var(--background)',
                borderColor: 'var(--oc-edge-muted)',
              }}
            >
              <div className="font-semibold" style={{ color: 'var(--foreground)' }}>
                {PANEL_META[activeContextPanel].subtitle}
              </div>
              <p className="leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                {PANEL_META[activeContextPanel].hint}
              </p>
              {activeWorkspacePath && (
                <div
                  className="truncate rounded border px-2 py-1 font-mono text-[11px]"
                  style={{
                    backgroundColor: 'var(--sidebar)',
                    borderColor: 'var(--divider)',
                    color: 'var(--fg-secondary)',
                  }}
                  title={activeWorkspacePath}
                >
                  {activeWorkspacePath}
                </div>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
