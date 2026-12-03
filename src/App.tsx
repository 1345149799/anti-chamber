import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from 'sonner';
import { CommandPalette } from './components/CommandPalette';
import { Composer } from './components/Composer';
import { ContextPanelPane } from './components/layout/ContextPanelPane';
import { RightRail } from './components/layout/RightRail';
import { WorkStatusPanel } from './components/layout/WorkStatusPanel';
import { MessageList } from './components/MessageList';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { SidebarSectionModal } from './components/sidebar/SidebarSectionModal';
import { TopBar } from './components/TopBar';
import { useChamberStore } from './store/useChamberStore';

export default function App() {
  const {
    init,
    sidebarOpen,
    workStatusOpen,
    commandPaletteOpen,
    settingsOpen,
    setSidebarOpen,
    setWorkStatusOpen,
    setCommandPaletteOpen,
    openSettings,
    setSettingsOpen,
  } = useChamberStore();

  useEffect(() => {
    init();
  }, [init]);

  // Global OpenChamber keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarOpen(!sidebarOpen);
      } else if (mod && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setWorkStatusOpen(!workStatusOpen);
      } else if (mod && e.key === ',') {
        e.preventDefault();
        if (settingsOpen) setSettingsOpen(false);
        else openSettings('appearance');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commandPaletteOpen,
    sidebarOpen,
    workStatusOpen,
    settingsOpen,
    setCommandPaletteOpen,
    setSidebarOpen,
    setWorkStatusOpen,
    openSettings,
    setSettingsOpen,
  ]);

  return (
    <div className="flex h-full w-full overflow-hidden" style={{ backgroundColor: 'var(--background)' }}>
      {/* Strip 1: Left Multi-Function Sidebar */}
      <AnimatePresence initial={false}>{sidebarOpen && <Sidebar />}</AnimatePresence>

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />

        {/* Horizontal multi-strip workspace: Chat always visible + WorkStatus strip + ContextPanel strip + Persistent RightRail */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Strip 2: Core Chat Column (always visible, dynamically squeezed by right strips) */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <MessageList />
            <Composer />
          </div>

          {/* Strip 3: Auto-height WorkStatus card (squeezes Chat when open) */}
          <WorkStatusPanel />

          {/* Strip 4: Dynamic ContextPanel strip (Files/Diff/Terminal/Worktrees/Browser/Pages — squeezes Chat, never replaces it) */}
          <ContextPanelPane />

          {/* Strip 5: Persistent far-right icon rail */}
          <RightRail />
        </div>
      </main>

      <CommandPalette />
      <SettingsModal />
      <SidebarSectionModal />

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--popover)',
            color: 'var(--foreground)',
            border: '1px solid var(--oc-edge)',
            boxShadow: 'var(--oc-elevation-floating)',
            fontSize: '12.5px',
          },
        }}
      />
    </div>
  );
}
