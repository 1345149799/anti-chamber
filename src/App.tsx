import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from 'sonner';
import { CommandPalette } from './components/CommandPalette';
import { Composer } from './components/Composer';
import { PlaceholderSurface } from './components/layout/PlaceholderSurface';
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
    activeSurfaceTab,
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
      <AnimatePresence initial={false}>{sidebarOpen && <Sidebar />}</AnimatePresence>

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <div className="relative flex min-w-0 flex-1 overflow-hidden">
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              {activeSurfaceTab === 'chat' ? (
                <>
                  <MessageList />
                  <Composer />
                </>
              ) : (
                <PlaceholderSurface tab={activeSurfaceTab} />
              )}
            </div>

            {/* Auto-sizing floating WorkStatus card: docks self-start on wide screens (no overlap), overlays on narrow screens */}
            <WorkStatusPanel />
          </div>

          {/* Persistent right-edge workspace rail */}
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
