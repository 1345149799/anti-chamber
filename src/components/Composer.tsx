import { useRef, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { useChamberStore } from '../store/useChamberStore';

export function Composer() {
  const {
    sessions,
    activeSessionId,
    sendPrompt,
    cancelPrompt,
    setMode,
    setModel,
    setConfigOption,
  } = useChamberStore();

  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const busy = Boolean(activeSession?.busy);

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await sendPrompt(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  };

  return (
    <div className="shrink-0 px-4 pb-4 pt-2 sm:px-6">
      <div className="mx-auto max-w-[820px]">
        <div
          className="rounded-[10px] border transition-all focus-within:border-[var(--primary-active)] focus-within:shadow-[0_0_0_3px_var(--focus-ring)]"
          style={{
            backgroundColor: 'var(--sidebar-bg)',
            borderColor: 'var(--border)',
          }}
        >
          <textarea
            ref={textareaRef}
            rows={2}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="向 Antigravity 发送消息… (Enter 发送，Shift+Enter 换行)"
            className="block w-full resize-none bg-transparent px-3.5 pt-3 pb-2 text-[14px] leading-relaxed outline-none placeholder:text-[var(--fg-muted)]"
            style={{ color: 'var(--fg)' }}
          />

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t px-2.5 py-1.5 text-xs"
            style={{ borderColor: 'var(--divider)' }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Mode selector */}
              {activeSession && activeSession.availableModes.length > 0 && (
                <select
                  value={activeSession.currentModeId || ''}
                  onChange={(e) => void setMode(e.target.value)}
                  className="rounded-md border px-2 py-1 text-[11.5px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--divider)',
                    color: 'var(--fg-secondary)',
                  }}
                  title="运行模式"
                >
                  {activeSession.availableModes.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              )}

              {/* Model selector */}
              {activeSession && activeSession.availableModels.length > 0 && (
                <select
                  value={activeSession.currentModelId || ''}
                  onChange={(e) => void setModel(e.target.value)}
                  className="max-w-[220px] truncate rounded-md border px-2 py-1 text-[11.5px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--divider)',
                    color: 'var(--fg-secondary)',
                  }}
                  title="模型"
                >
                  {activeSession.availableModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              )}

              {/* Dynamic ACP config options (e.g. reasoning effort) */}
              {activeSession?.configOptions
                .filter((c) => Array.isArray(c.options) && c.options.length > 0)
                .map((cfg) => (
                  <select
                    key={cfg.id}
                    value={cfg.currentValue || ''}
                    onChange={(e) => void setConfigOption(cfg.id, e.target.value)}
                    className="rounded-md border px-2 py-1 text-[11.5px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg)',
                      borderColor: 'var(--divider)',
                      color: 'var(--fg-secondary)',
                    }}
                    title={cfg.description || cfg.name}
                  >
                    {cfg.options!.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {cfg.name}: {opt.name}
                      </option>
                    ))}
                  </select>
                ))}
            </div>

            <div className="flex items-center gap-1.5">
              {busy ? (
                <button
                  type="button"
                  onClick={() => void cancelPrompt()}
                  className="flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--status-error)' }}
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>停止</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!text.trim()}
                  onClick={() => void handleSubmit()}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-white transition-opacity disabled:opacity-40"
                  style={{ backgroundColor: 'var(--primary)' }}
                  title="发送"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
