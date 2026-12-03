import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useChamberStore } from '../store/useChamberStore';
import type { ThemePreference } from '../types';

export function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    settings,
    status,
    updateSettings,
    connectAcp,
    disconnectAcp,
  } = useChamberStore();

  const [agyPath, setAgyPath] = useState('');
  const [monoFont, setMonoFont] = useState('');
  const [theme, setTheme] = useState<ThemePreference>('system');

  useEffect(() => {
    if (settings) {
      setAgyPath(settings.agyPath);
      setMonoFont(settings.monoFont);
      setTheme(settings.theme);
    }
  }, [settings, settingsOpen]);

  if (!settingsOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({ agyPath: agyPath.trim(), monoFont: monoFont.trim(), theme });
    setSettingsOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl border shadow-lg"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--divider)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: 'var(--divider)' }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>
            Anti-Chamber 设置
          </h2>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="rounded p-1 hover:bg-[var(--hover-bg)]"
            style={{ color: 'var(--fg-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-4 text-xs">
          <div>
            <label className="mb-1 block font-medium" style={{ color: 'var(--fg)' }}>
              Antigravity CLI (`agy`) 路径
            </label>
            <input
              type="text"
              value={agyPath}
              onChange={(e) => setAgyPath(e.target.value)}
              className="w-full rounded-md border px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[var(--primary)]"
              style={{
                backgroundColor: 'var(--sidebar-bg)',
                borderColor: 'var(--border)',
                color: 'var(--fg)',
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium" style={{ color: 'var(--fg)' }}>
                界面主题
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemePreference)}
                className="w-full rounded-md border px-2.5 py-1.5 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--sidebar-bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--fg)',
                }}
              >
                <option value="system">跟随系统</option>
                <option value="light">浅色 (JetBrains Light)</option>
                <option value="dark">深色 (OpenChamber Dark)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-medium" style={{ color: 'var(--fg)' }}>
                等宽代码字体
              </label>
              <input
                type="text"
                value={monoFont}
                onChange={(e) => setMonoFont(e.target.value)}
                className="w-full rounded-md border px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[var(--primary)]"
                style={{
                  backgroundColor: 'var(--sidebar-bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--fg)',
                }}
              />
            </div>
          </div>

          {/* ACP Status Box */}
          <div
            className="rounded-lg border p-3 space-y-2"
            style={{
              backgroundColor: 'var(--sidebar-bg)',
              borderColor: 'var(--divider)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium" style={{ color: 'var(--fg)' }}>
                ACP 连接状态：{status.state}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void connectAcp()}
                  className="flex items-center gap-1 rounded border px-2 py-1 hover:bg-[var(--hover-bg)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>重连</span>
                </button>
                {status.state === 'connected' && (
                  <button
                    type="button"
                    onClick={() => void disconnectAcp()}
                    className="rounded border px-2 py-1 hover:bg-[var(--hover-bg)]"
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
                className="max-h-28 overflow-auto rounded border p-2 font-mono text-[10.5px]"
                style={{
                  backgroundColor: 'var(--code-bg)',
                  borderColor: 'var(--divider)',
                  color: 'var(--fg-muted)',
                }}
              >
                {status.stderrTail.join('\n')}
              </pre>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded-md border px-3 py-1.5 hover:bg-[var(--hover-bg)]"
              style={{ borderColor: 'var(--border)', color: 'var(--fg-secondary)' }}
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-md px-3 py-1.5 font-medium text-white"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              保存设置
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
