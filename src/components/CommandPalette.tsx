import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  MessageSquare,
  Palette,
  PanelLeft,
  Plus,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { FRAMER_EXIT_TRANSITION, FRAMER_POPUP_TRANSITION } from '../lib/motion/springs';
import { OPENCHAMBER_THEMES } from '../lib/theme/presets';
import { useChamberStore } from '../store/useChamberStore';

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    sessions,
    sidebarOpen,
    workStatusOpen,
    setActiveSession,
    createSession,
    setSidebarOpen,
    setWorkStatusOpen,
    openSettings,
    openSectionModal,
    connectAcp,
    updateSettings,
  } = useChamberStore();

  const close = () => setCommandPaletteOpen(false);

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FRAMER_EXIT_TRANSITION}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-[2px]"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -4 }}
            transition={FRAMER_POPUP_TRANSITION}
            className="oc-floating w-full max-w-xl overflow-hidden rounded-xl border"
            style={{
              backgroundColor: 'var(--popover)',
              borderColor: 'var(--oc-edge)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Command className="flex flex-col" label="全局命令面板">
              <div
                className="flex items-center gap-2 border-b px-3.5 py-2.5"
                style={{ borderColor: 'var(--divider)' }}
              >
                <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                <Command.Input
                  autoFocus
                  placeholder="搜索命令、切换会话或实时切换 OpenChamber 主题…"
                  className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[var(--muted-foreground)]"
                  style={{ color: 'var(--foreground)' }}
                />
                <kbd
                  className="rounded border px-1.5 py-0.5 text-[10.5px]"
                  style={{ borderColor: 'var(--divider)', color: 'var(--muted-foreground)' }}
                >
                  ESC
                </kbd>
              </div>

              <Command.List className="max-h-[380px] overflow-y-auto p-1.5 text-xs">
                <Command.Empty className="py-8 text-center text-xs" style={{ color: 'var(--muted-foreground)' }}>
                  没有匹配的命令或会话
                </Command.Empty>

                <Command.Group
                  heading="常用操作"
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--muted-foreground)]"
                >
                  <Command.Item
                    onSelect={() => {
                      close();
                      void createSession();
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 aria-selected:bg-[var(--user-bubble-bg)]"
                  >
                    <Plus className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                    <span>新建 Antigravity 对话</span>
                  </Command.Item>

                  <Command.Item
                    onSelect={() => {
                      close();
                      setSidebarOpen(!sidebarOpen);
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 aria-selected:bg-[var(--user-bubble-bg)]"
                  >
                    <PanelLeft className="h-3.5 w-3.5" style={{ color: 'var(--muted-foreground)' }} />
                    <span>{sidebarOpen ? '收起左侧边栏' : '展开左侧边栏'}</span>
                    <span className="ml-auto font-mono text-[10.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      Ctrl+B
                    </span>
                  </Command.Item>

                  <Command.Item
                    onSelect={() => {
                      close();
                      setWorkStatusOpen(!workStatusOpen);
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 aria-selected:bg-[var(--user-bubble-bg)]"
                  >
                    <Activity className="h-3.5 w-3.5" style={{ color: 'var(--muted-foreground)' }} />
                    <span>{workStatusOpen ? '隐藏右侧工作状态面板' : '显示右侧工作状态面板'}</span>
                    <span className="ml-auto font-mono text-[10.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      Ctrl+J
                    </span>
                  </Command.Item>

                  <Command.Item
                    onSelect={() => {
                      close();
                      openSectionModal(null);
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 aria-selected:bg-[var(--user-bubble-bg)]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--muted-foreground)' }} />
                    <span>新建自定义侧栏分组</span>
                  </Command.Item>

                  <Command.Item
                    onSelect={() => {
                      close();
                      void connectAcp();
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 aria-selected:bg-[var(--user-bubble-bg)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" style={{ color: 'var(--muted-foreground)' }} />
                    <span>重新连接 agy acp 服务端</span>
                  </Command.Item>

                  <Command.Item
                    onSelect={() => {
                      close();
                      openSettings('appearance');
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 aria-selected:bg-[var(--user-bubble-bg)]"
                  >
                    <Settings className="h-3.5 w-3.5" style={{ color: 'var(--muted-foreground)' }} />
                    <span>打开设置</span>
                    <span className="ml-auto font-mono text-[10.5px]" style={{ color: 'var(--muted-foreground)' }}>
                      Ctrl+,
                    </span>
                  </Command.Item>
                </Command.Group>

                {sessions.filter((s) => !s.archived).length > 0 && (
                  <Command.Group
                    heading="切换对话"
                    className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--muted-foreground)]"
                  >
                    {sessions
                      .filter((s) => !s.archived)
                      .slice(0, 12)
                      .map((ses) => (
                        <Command.Item
                          key={ses.id}
                          value={`${ses.title} ${ses.cwd}`}
                          onSelect={() => {
                            close();
                            setActiveSession(ses.id);
                          }}
                          className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 aria-selected:bg-[var(--user-bubble-bg)]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                          <span className="truncate">{ses.title}</span>
                          <span
                            className="ml-auto max-w-[180px] truncate font-mono text-[10.5px]"
                            style={{ color: 'var(--muted-foreground)' }}
                          >
                            {ses.cwd}
                          </span>
                        </Command.Item>
                      ))}
                  </Command.Group>
                )}

                <Command.Group
                  heading="切换内置主题"
                  className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--muted-foreground)]"
                >
                  {OPENCHAMBER_THEMES.map((theme) => {
                    const applyTheme = () => {
                      close();
                      void updateSettings(
                        theme.variant === 'dark'
                          ? { themeMode: 'dark', darkThemeId: theme.id }
                          : { themeMode: 'light', lightThemeId: theme.id }
                      );
                      toast.success(`已切换主题：${theme.name} (${theme.variant})`, { id: 'theme-switch' });
                    };
                    return (
                    <Command.Item
                      key={theme.id}
                      value={`theme 主题 ${theme.name} ${theme.id} ${theme.variant}`}
                      onSelect={applyTheme}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applyTheme();
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 aria-selected:bg-[var(--user-bubble-bg)]"
                    >
                      <Palette className="h-3.5 w-3.5 shrink-0" style={{ color: theme.colors.primary.base }} />
                      <span>
                        {theme.name} · {theme.variant === 'dark' ? '深色' : '浅色'}
                      </span>
                      <span className="ml-auto flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-full border"
                          style={{
                            backgroundColor: theme.colors.surface.background,
                            borderColor: theme.colors.interactive.border,
                          }}
                        />
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: theme.colors.primary.base }}
                        />
                      </span>
                    </Command.Item>
                    );
                  })}
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
