import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Composer } from './components/Composer';
import { MessageList } from './components/MessageList';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useChamberStore } from './store/useChamberStore';

export default function App() {
  const { init, sidebarOpen, toastError, clearError } = useChamberStore();

  useEffect(() => {
    init();
  }, [init]);

  return (
    <div className="flex h-full w-full overflow-hidden" style={{ backgroundColor: 'var(--bg)' }}>
      {sidebarOpen && <Sidebar />}

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />

        {toastError && (
          <div
            className="mx-4 mt-2 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs sm:mx-6"
            style={{
              backgroundColor: 'var(--status-error-bg)',
              borderColor: 'var(--status-error)',
              color: 'var(--status-error)',
            }}
          >
            <span className="truncate">{toastError}</span>
            <button type="button" onClick={clearError} className="shrink-0 p-0.5 hover:opacity-75">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <MessageList />
        <Composer />
      </main>

      <SettingsModal />
    </div>
  );
}
