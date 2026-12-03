// Persistent right-edge context surface rail (ported from OpenChamber ContextPanelRail)

import { motion } from 'framer-motion';
import {
  BookOpen,
  FolderTree,
  GitBranch,
  GitCompareArrows,
  Globe,
  MessageSquare,
  Terminal,
} from 'lucide-react';
import { FRAMER_LAYOUT_TRANSITION } from '../../lib/motion/springs';
import { useChamberStore } from '../../store/useChamberStore';
import type { WorkspaceSurfaceTab } from '../../types';

const RAIL_ITEMS: Array<{
  id: WorkspaceSurfaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  placeholder?: boolean;
}> = [
  { id: 'chat', label: '对话 (Chat)', icon: MessageSquare },
  { id: 'files', label: '文件 (Files)', icon: FolderTree, placeholder: true },
  { id: 'diff', label: '变更 (Diff)', icon: GitCompareArrows, placeholder: true },
  { id: 'terminal', label: '终端 (Terminal)', icon: Terminal, placeholder: true },
  { id: 'worktrees', label: 'Worktrees', icon: GitBranch, placeholder: true },
  { id: 'browser', label: '预览 (Browser)', icon: Globe, placeholder: true },
  { id: 'pages', label: '知识页 (Pages)', icon: BookOpen, placeholder: true },
];

export function RightRail() {
  const { activeSurfaceTab, setActiveSurfaceTab } = useChamberStore();

  return (
    <nav
      aria-label="常驻右侧工作区侧边栏"
      className="flex h-full w-11 shrink-0 flex-col items-center gap-1 border-l py-2 select-none"
      style={{
        backgroundColor: 'var(--sidebar)',
        borderColor: 'var(--divider)',
      }}
    >
      {RAIL_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeSurfaceTab === item.id;
        return (
          <div key={item.id} className="group relative flex w-full items-center justify-center">
            {isActive && (
              <motion.span
                layoutId="oc-right-rail-indicator"
                transition={FRAMER_LAYOUT_TRANSITION}
                className="absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full"
                style={{ backgroundColor: 'var(--primary)' }}
              />
            )}

            <button
              type="button"
              onClick={() => setActiveSurfaceTab(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
              style={{
                backgroundColor: isActive ? 'var(--user-bubble-bg)' : 'transparent',
                color: isActive ? 'var(--primary)' : 'var(--muted-foreground)',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'var(--interactive-hover)';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <Icon className="h-[17px] w-[17px]" />
            </button>

            {/* Left-anchored floating tooltip */}
            <div
              className="oc-floating pointer-events-none absolute right-full mr-2 z-40 whitespace-nowrap rounded-md border px-2 py-1 text-[11.5px] opacity-0 transition-opacity duration-150 group-hover:opacity-100"
              style={{
                backgroundColor: 'var(--popover)',
                borderColor: 'var(--oc-edge)',
                color: 'var(--foreground)',
              }}
            >
              <span>{item.label}</span>
              {item.placeholder && (
                <span className="ml-1.5 text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
                  占位
                </span>
              )}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
