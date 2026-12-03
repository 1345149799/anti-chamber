import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bot,
  Check,
  Cpu,
  GitBranch,
  Globe,
  Keyboard,
  Palette,
  Plug,
  Puzzle,
  RefreshCw,
  Server,
  SlidersHorizontal,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { FRAMER_EXIT_TRANSITION, FRAMER_POPUP_TRANSITION } from '../lib/motion/springs';
import { OPENCHAMBER_THEMES } from '../lib/theme/presets';
import { useChamberStore, type SettingsTabId } from '../store/useChamberStore';
import type { ThemeMode, UiFontWeight, WorkStatusSectionId } from '../types';

const NAV_ITEMS: Array<{
  id: SettingsTabId;
  label: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  placeholder?: boolean;
}> = [
  { id: 'appearance', label: '外观与主题', icon: Palette },
  { id: 'sidebar', label: '侧栏与分组', icon: SlidersHorizontal },
  { id: 'work-status', label: '工作状态面板', icon: Activity },
  { id: 'acp', label: 'ACP 运行时', icon: Cpu },
  { id: 'shortcuts', label: '快捷键', icon: Keyboard },
  { id: 'providers', label: 'Providers', icon: Server, placeholder: true },
  { id: 'agents', label: 'Agents', icon: Bot, placeholder: true },
  { id: 'skills', label: 'Skills', icon: Sparkles, placeholder: true },
  { id: 'mcp', label: 'MCP 服务', icon: Plug, placeholder: true },
  { id: 'git', label: 'Git 与身份', icon: GitBranch, placeholder: true },
  { id: 'remote', label: 'SSH / Relay', icon: Globe, placeholder: true },
  { id: 'extensions', label: '插件扩展', icon: Puzzle, placeholder: true },
];

const PLACEHOLDER_NOTES: Record<string, { title: string; detail: string }> = {
  providers: {
    title: '模型供应商（Providers）',
    detail: '当前版本直连 Antigravity ACP（使用 Google Antigravity 原生模型目录）。多 ACP 后端或外部 Provider 入口已预留。',
  },
  agents: {
    title: '智能体配置（Agents）',
    detail: '保留 OpenChamber Agents 配置外观入口；Antigravity 当前通过 ACP Mode（default / accept-edits / auto / plan）进行控制。',
  },
  skills: {
    title: '技能库（Skills）',
    detail: '后续可对接读写本机 ~/.agents/skills/ 与 ~/.gemini/antigravity/skills/ 目录，实现可视化启停。',
  },
  mcp: {
    title: 'MCP 服务管理（MCP）',
    detail: 'ACP 协议的 session/new 原生支持注入 mcpServers，后续可在此可视化管理要挂载给 Antigravity 的本地 MCP。',
  },
  git: {
    title: 'Git 与提交身份（Git Identities）',
    detail: '保留 OpenChamber Git 配置入口，待与顶部 Diff / Worktrees 面板一并点亮。',
  },
  remote: {
    title: '远程 SSH 与中继（SSH / Tunnel / Relay）',
    detail: '保留 OpenChamber 远程连接管理外观入口，待后续按需接入。',
  },
  extensions: {
    title: '扩展与伴生插件（Extensions）',
    detail: '保留 OpenChamber Extensions 页面外观入口，后续可对接本地 MCP 扩展工具。',
  },
};

const WORK_STATUS_ITEMS: Array<{ id: WorkStatusSectionId; label: string; desc: string }> = [
  { id: 'status', label: '工作状态', desc: '显示 ACP 运行态、模型、模式与本轮耗时' },
  { id: 'tasks', label: '执行计划', desc: '实时展示 ACP plan 步骤进度与勾选状态' },
  { id: 'activity', label: '工具活动', desc: '汇总当前会话最近的工具调用记录' },
  { id: 'files', label: '涉及文件', desc: '自动收集本轮读取或修改过的工作区文件' },
  { id: 'subagents', label: '子智能体（占位）', desc: '预留 ACP 子智能体追踪区块' },
  { id: 'mcp', label: 'MCP 服务（占位）', desc: '预留本地 MCP 服务状态区块' },
];

export function SettingsModal() {
  const {
    settingsOpen,
    settingsTab,
    setSettingsOpen,
    setSettingsTab,
    settings,
    status,
    updateSettings,
    connectAcp,
    disconnectAcp,
    openSectionModal,
    toggleWorkStatusSectionHidden,
  } = useChamberStore();

  const [agyPath, setAgyPath] = useState('');
  const [monoFont, setMonoFont] = useState('');

  useEffect(() => {
    if (settings && settingsOpen) {
      setAgyPath(settings.agyPath);
      setMonoFont(settings.monoFont);
    }
  }, [settings, settingsOpen]);

  const lightThemes = OPENCHAMBER_THEMES.filter((t) => t.variant === 'light');
  const darkThemes = OPENCHAMBER_THEMES.filter((t) => t.variant === 'dark');

  return (
    <AnimatePresence>
      {settingsOpen && settings && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FRAMER_EXIT_TRANSITION}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => setSettingsOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Anti-Chamber 设置"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 4 }}
            transition={FRAMER_POPUP_TRANSITION}
            className="oc-floating flex h-[min(640px,86vh)] w-full max-w-4xl overflow-hidden rounded-xl border"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--oc-edge)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Settings Navigation */}
            <aside
              className="flex w-52 shrink-0 flex-col border-r p-2.5 select-none"
              style={{
                backgroundColor: 'var(--sidebar)',
                borderColor: 'var(--divider)',
              }}
            >
              <div className="mb-2 px-2 py-1 text-[13px] font-semibold" style={{ color: 'var(--foreground)' }}>
                设置
              </div>

              <div className="flex-1 space-y-0.5 overflow-y-auto text-xs">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = settingsTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSettingsTab(item.id)}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--user-bubble-bg)' : 'transparent',
                        color: active ? 'var(--foreground)' : 'var(--fg-secondary)',
                      }}
                    >
                      <Icon
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: active ? 'var(--primary)' : 'var(--muted-foreground)' }}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
                      {item.placeholder && (
                        <span
                          className="rounded px-1 text-[9.5px]"
                          style={{ backgroundColor: 'var(--elevated)', color: 'var(--muted-foreground)' }}
                        >
                          占位
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Content Area */}
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <div
                className="flex h-12 shrink-0 items-center justify-between border-b px-5"
                style={{ borderColor: 'var(--divider)' }}
              >
                <h2 className="text-[15px] font-semibold" style={{ color: 'var(--foreground)' }}>
                  {NAV_ITEMS.find((n) => n.id === settingsTab)?.label}
                </h2>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-md p-1.5 transition-colors hover:bg-[var(--interactive-hover)]"
                  style={{ color: 'var(--muted-foreground)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 text-xs">
                {settingsTab === 'appearance' && (
                  <div className="space-y-6">
                    {/* Theme mode segmented control */}
                    <div className="space-y-2">
                      <div className="text-[13px] font-semibold" style={{ color: 'var(--foreground)' }}>
                        颜色模式
                      </div>
                      <div className="inline-flex rounded-lg border p-0.5" style={{ borderColor: 'var(--divider)', backgroundColor: 'var(--sidebar)' }}>
                        {(
                          [
                            ['system', '跟随系统'],
                            ['light', '浅色模式'],
                            ['dark', '深色模式'],
                          ] as Array<[ThemeMode, string]>
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => void updateSettings({ themeMode: mode })}
                            className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
                            style={{
                              backgroundColor: settings.themeMode === mode ? 'var(--background)' : 'transparent',
                              color: settings.themeMode === mode ? 'var(--foreground)' : 'var(--muted-foreground)',
                              boxShadow: settings.themeMode === mode ? 'var(--oc-elevation-button)' : 'none',
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Light themes grid */}
                    <div className="space-y-2">
                      <div className="text-[13px] font-semibold" style={{ color: 'var(--foreground)' }}>
                        浅色主题预设（OpenChamber 原版）
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {lightThemes.map((t) => {
                          const selected = settings.lightThemeId === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => void updateSettings({ lightThemeId: t.id, themeMode: 'light' })}
                              className="flex flex-col gap-2 rounded-lg border p-2.5 text-left transition-all"
                              style={{
                                borderColor: selected ? 'var(--primary)' : 'var(--divider)',
                                backgroundColor: selected ? 'var(--user-bubble-bg)' : 'var(--sidebar)',
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                                  {t.name}
                                </span>
                                {selected && <Check className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />}
                              </div>
                              <div className="flex items-center gap-1.5">
                                {[
                                  t.colors.surface.background,
                                  t.colors.surface.muted,
                                  t.colors.primary.base,
                                  t.colors.chat?.userMessageBackground || t.colors.surface.subtle,
                                ].map((col, idx) => (
                                  <span
                                    key={idx}
                                    className="h-4 w-4 rounded border"
                                    style={{ backgroundColor: col, borderColor: 'rgba(0,0,0,0.12)' }}
                                  />
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Dark themes grid */}
                    <div className="space-y-2">
                      <div className="text-[13px] font-semibold" style={{ color: 'var(--foreground)' }}>
                        深色主题预设（OpenChamber 原版）
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {darkThemes.map((t) => {
                          const selected = settings.darkThemeId === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => void updateSettings({ darkThemeId: t.id, themeMode: 'dark' })}
                              className="flex flex-col gap-2 rounded-lg border p-2.5 text-left transition-all"
                              style={{
                                borderColor: selected ? 'var(--primary)' : 'var(--divider)',
                                backgroundColor: selected ? 'var(--user-bubble-bg)' : 'var(--sidebar)',
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                                  {t.name}
                                </span>
                                {selected && <Check className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />}
                              </div>
                              <div className="flex items-center gap-1.5">
                                {[
                                  t.colors.surface.background,
                                  t.colors.surface.elevated,
                                  t.colors.primary.base,
                                  t.colors.chat?.userMessageBackground || t.colors.surface.subtle,
                                ].map((col, idx) => (
                                  <span
                                    key={idx}
                                    className="h-4 w-4 rounded border"
                                    style={{ backgroundColor: col, borderColor: 'rgba(255,255,255,0.14)' }}
                                  />
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Typography & Density */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-medium" style={{ color: 'var(--foreground)' }}>
                          等宽代码字体
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={monoFont}
                            onChange={(e) => setMonoFont(e.target.value)}
                            className="w-full rounded-md border px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[var(--primary)]"
                            style={{
                              backgroundColor: 'var(--sidebar)',
                              borderColor: 'var(--border)',
                              color: 'var(--foreground)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              void updateSettings({ monoFont: monoFont.trim() || 'Maple Mono NF CN' });
                              toast.success('字体已更新');
                            }}
                            className="shrink-0 rounded-md px-2.5 py-1.5 font-medium text-white"
                            style={{ backgroundColor: 'var(--primary)' }}
                          >
                            应用
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block font-medium" style={{ color: 'var(--foreground)' }}>
                          界面字重与阅读列宽
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={settings.uiFontWeight}
                            onChange={(e) => void updateSettings({ uiFontWeight: e.target.value as UiFontWeight })}
                            className="flex-1 rounded-md border px-2 py-1.5 text-xs outline-none"
                            style={{
                              backgroundColor: 'var(--sidebar)',
                              borderColor: 'var(--border)',
                              color: 'var(--foreground)',
                            }}
                          >
                            <option value="regular">常规 (400)</option>
                            <option value="balanced">均衡 (450)</option>
                            <option value="medium">偏粗 (500)</option>
                          </select>

                          <select
                            value={settings.chatWidth}
                            onChange={(e) =>
                              void updateSettings({ chatWidth: e.target.value as 'normal' | 'wider' })
                            }
                            className="flex-1 rounded-md border px-2 py-1.5 text-xs outline-none"
                            style={{
                              backgroundColor: 'var(--sidebar)',
                              borderColor: 'var(--border)',
                              color: 'var(--foreground)',
                            }}
                          >
                            <option value="normal">标准列宽 (48rem)</option>
                            <option value="wider">宽屏列宽 (64rem)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {settingsTab === 'sidebar' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[13px] font-semibold" style={{ color: 'var(--foreground)' }}>
                          侧栏多功能分组（sidebarSections）
                        </div>
                        <p className="mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
                          可在侧栏直接拖拽抓手重排顺序，或在此创建自定义筛选分组（独立保存在 ~/.config/anti-chamber/）。
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          openSectionModal(null);
                        }}
                        className="shrink-0 rounded-md px-3 py-1.5 font-medium text-white"
                        style={{ backgroundColor: 'var(--primary)' }}
                      >
                        新建分组
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {settings.sidebarSections.map((sec) => (
                        <div
                          key={sec.kind === 'builtin' ? sec.id : sec.id}
                          className="flex items-center justify-between rounded-lg border px-3 py-2"
                          style={{
                            backgroundColor: 'var(--sidebar)',
                            borderColor: 'var(--divider)',
                          }}
                        >
                          <div>
                            <div className="font-medium" style={{ color: 'var(--foreground)' }}>
                              {sec.kind === 'custom' ? sec.name : `内置分区：${sec.id}`}
                            </div>
                            <div className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
                              {sec.kind === 'custom'
                                ? `时间=${sec.filter.activity} · 关键词=${sec.filter.text.join('/') || '无'}`
                                : 'OpenChamber 原生内置分区'}
                            </div>
                          </div>
                          {sec.kind === 'custom' && (
                            <button
                              type="button"
                              onClick={() => {
                                setSettingsOpen(false);
                                openSectionModal(sec);
                              }}
                              className="rounded border px-2 py-1 hover:bg-[var(--interactive-hover)]"
                              style={{ borderColor: 'var(--border)', color: 'var(--fg-secondary)' }}
                            >
                              编辑
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {settingsTab === 'work-status' && (
                  <div className="space-y-4">
                    <label
                      className="flex cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5"
                      style={{ backgroundColor: 'var(--sidebar)', borderColor: 'var(--divider)' }}
                    >
                      <div>
                        <div className="font-medium" style={{ color: 'var(--foreground)' }}>
                          默认启用右侧工作状态面板（WorkStatusPanel）
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
                          快捷键 Ctrl+J 可随时收起或展开
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.workStatusPanelEnabled}
                        onChange={(e) => void updateSettings({ workStatusPanelEnabled: e.target.checked })}
                      />
                    </label>

                    <div className="space-y-1.5">
                      <div className="font-semibold" style={{ color: 'var(--foreground)' }}>
                        面板子区块显隐
                      </div>
                      {WORK_STATUS_ITEMS.map((item) => {
                        const visible = !settings.workStatusHiddenSections.includes(item.id);
                        return (
                          <label
                            key={item.id}
                            className="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2"
                            style={{ backgroundColor: 'var(--sidebar)', borderColor: 'var(--divider)' }}
                          >
                            <div>
                              <div className="font-medium" style={{ color: 'var(--foreground)' }}>
                                {item.label}
                              </div>
                              <div className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
                                {item.desc}
                              </div>
                            </div>
                            <input
                              type="checkbox"
                              checked={visible}
                              onChange={() => void toggleWorkStatusSectionHidden(item.id)}
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {settingsTab === 'acp' && (
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block font-medium" style={{ color: 'var(--foreground)' }}>
                        Antigravity CLI（`agy`）可执行路径
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={agyPath}
                          onChange={(e) => setAgyPath(e.target.value)}
                          className="w-full rounded-md border px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[var(--primary)]"
                          style={{
                            backgroundColor: 'var(--sidebar)',
                            borderColor: 'var(--border)',
                            color: 'var(--foreground)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await updateSettings({ agyPath: agyPath.trim() });
                            toast.success('已保存 agy 路径');
                          }}
                          className="shrink-0 rounded-md px-3 py-1.5 font-medium text-white"
                          style={{ backgroundColor: 'var(--primary)' }}
                        >
                          保存
                        </button>
                      </div>
                    </div>

                    <div
                      className="space-y-2.5 rounded-lg border p-3.5"
                      style={{ backgroundColor: 'var(--sidebar)', borderColor: 'var(--divider)' }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium" style={{ color: 'var(--foreground)' }}>
                            连接状态：{status.state}
                          </div>
                          {status.agentInfo?.name && (
                            <div className="font-mono text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
                              {status.agentInfo.name} v{status.agentInfo.version} · ACP v{status.protocolVersion ?? 1}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void connectAcp()}
                            className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 hover:bg-[var(--interactive-hover)]"
                            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>重连</span>
                          </button>
                          {status.state === 'connected' && (
                            <button
                              type="button"
                              onClick={() => void disconnectAcp()}
                              className="rounded-md border px-2.5 py-1 hover:bg-[var(--interactive-hover)]"
                              style={{ borderColor: 'var(--border)', color: 'var(--status-error)' }}
                            >
                              断开
                            </button>
                          )}
                        </div>
                      </div>

                      {status.error && (
                        <div className="font-mono text-[11px]" style={{ color: 'var(--status-error)' }}>
                          {status.error}
                        </div>
                      )}

                      {status.stderrTail.length > 0 && (
                        <pre
                          className="max-h-40 overflow-auto rounded border p-2 font-mono text-[11px]"
                          style={{
                            backgroundColor: 'var(--code-bg)',
                            borderColor: 'var(--divider)',
                            color: 'var(--muted-foreground)',
                          }}
                        >
                          {status.stderrTail.join('\n')}
                        </pre>
                      )}
                    </div>
                  </div>
                )}

                {settingsTab === 'shortcuts' && (
                  <div className="space-y-2">
                    {[
                      ['Ctrl + K / ⌘K', '打开全局命令面板（切会话 / 切主题 / 执行命令）'],
                      ['Ctrl + B / ⌘B', '展开或收起左侧多功能侧栏'],
                      ['Ctrl + J / ⌘J', '展开或收起右侧工作状态面板（WorkStatusPanel）'],
                      ['Ctrl + , / ⌘,', '打开设置弹窗'],
                      ['@', '在输入框中唤起本地工作区文件补全'],
                      ['Ctrl + V', '在输入框直接粘贴剪贴板截图作为 ACP 图片附件'],
                      ['Enter / Shift + Enter', '发送消息 / 换行'],
                    ].map(([key, desc]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between rounded-lg border px-3 py-2"
                        style={{ backgroundColor: 'var(--sidebar)', borderColor: 'var(--divider)' }}
                      >
                        <span style={{ color: 'var(--fg-secondary)' }}>{desc}</span>
                        <kbd
                          className="rounded border px-2 py-0.5 font-mono text-[11px]"
                          style={{
                            backgroundColor: 'var(--background)',
                            borderColor: 'var(--divider)',
                            color: 'var(--foreground)',
                          }}
                        >
                          {key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                )}

                {PLACEHOLDER_NOTES[settingsTab] && (
                  <div
                    className="rounded-xl border p-5 space-y-2.5"
                    style={{ backgroundColor: 'var(--sidebar)', borderColor: 'var(--divider)' }}
                  >
                    <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium" style={{ backgroundColor: 'var(--user-bubble-bg)', color: 'var(--primary)' }}>
                      <Wrench className="h-3 w-3" />
                      <span>外观占位分区 · 待后续指令接入</span>
                    </div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                      {PLACEHOLDER_NOTES[settingsTab].title}
                    </h3>
                    <p className="leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                      {PLACEHOLDER_NOTES[settingsTab].detail}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
