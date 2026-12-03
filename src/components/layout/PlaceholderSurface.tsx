import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  FolderTree,
  GitBranch,
  GitCompareArrows,
  Globe,
  Terminal,
} from 'lucide-react';
import { FRAMER_POPUP_TRANSITION } from '../../lib/motion/springs';
import { useChamberStore } from '../../store/useChamberStore';
import type { WorkspaceSurfaceTab } from '../../types';

const SURFACE_META: Record<
  Exclude<WorkspaceSurfaceTab, 'chat'>,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }>; hint: string }
> = {
  files: {
    title: '工作区文件树（Files）',
    subtitle: '复刻 OpenChamber 侧边文件树与 CodeMirror 只读/编辑预览工作区',
    icon: FolderTree,
    hint: '当前阶段已保留顶栏入口，@文件 补全已可直接检索本机工作区文件；完整文件浏览器待下一阶段接入。',
  },
  diff: {
    title: 'Git 变更与对比（Diff）',
    subtitle: '复刻 OpenChamber 变更文件列表、暂存区与分栏 Diff 审阅视图',
    icon: GitCompareArrows,
    hint: '当前阶段工具调用内的实时 Diff 已可在对话流展开查看；完整 Git 仓库提交面板待下一阶段接入。',
  },
  terminal: {
    title: '内置终端（Terminal）',
    subtitle: '复刻 OpenChamber 基于 PTY + xterm.js 的多标签内嵌终端',
    icon: Terminal,
    hint: '当前阶段保留外观与切换入口，后续接入 node-pty + WebSocket 后即可直接使用。',
  },
  worktrees: {
    title: 'Git Worktree 管理（Worktrees）',
    subtitle: '复刻 OpenChamber 多分支并行开发与独立 Worktree 会话隔离视图',
    icon: GitBranch,
    hint: '当前阶段保留外观入口，待后续指令对接本地 git worktree 命令。',
  },
  browser: {
    title: '内置预览窗格（BrowserPane）',
    subtitle: '复刻 OpenChamber 本地开发服务与交互页面并排预览窗格',
    icon: Globe,
    hint: '当前阶段保留外观入口，后续按需接入内嵌 iframe / Electron WebContentsView。',
  },
  pages: {
    title: '项目知识库（Pages）',
    subtitle: '复刻 OpenChamber 项目文档、笔记与 Agent 渲染页管理视图',
    icon: BookOpen,
    hint: '当前阶段保留侧栏 Pages 入口，后续可通过内置本地 MCP Server 赋能 Antigravity 读写知识页。',
  },
};

export function PlaceholderSurface({ tab }: { tab: Exclude<WorkspaceSurfaceTab, 'chat'> }) {
  const { setActiveSurfaceTab, activeWorkspacePath } = useChamberStore();
  const meta = SURFACE_META[tab];
  const Icon = meta.icon;

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={FRAMER_POPUP_TRANSITION}
        className="oc-panel-edge w-full max-w-md rounded-xl border p-6 text-center"
        style={{
          backgroundColor: 'var(--sidebar)',
          borderColor: 'var(--oc-edge)',
        }}
      >
        <div
          className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border"
          style={{
            backgroundColor: 'var(--background)',
            borderColor: 'var(--divider)',
            color: 'var(--primary)',
          }}
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium" style={{ backgroundColor: 'var(--user-bubble-bg)', color: 'var(--primary)' }}>
          外观占位入口 · 待后续指令点亮
        </div>

        <h2 className="mt-2 text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
          {meta.title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
          {meta.subtitle}
        </p>

        <div
          className="mt-4 rounded-lg border p-3 text-left text-[12px] leading-relaxed"
          style={{
            backgroundColor: 'var(--background)',
            borderColor: 'var(--divider)',
            color: 'var(--fg-secondary)',
          }}
        >
          {meta.hint}
          {activeWorkspacePath && (
            <div className="mt-2 truncate font-mono text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
              当前工作区：{activeWorkspacePath}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setActiveSurfaceTab('chat')}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>返回对话（Chat）</span>
        </button>
      </motion.div>
    </div>
  );
}
