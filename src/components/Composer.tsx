import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  AtSign,
  FileText,
  Folder,
  Image as ImageIcon,
  Mic,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { FRAMER_POPUP_TRANSITION } from '../lib/motion/springs';
import { useChamberStore } from '../store/useChamberStore';
import type { PromptAttachment, WorkspaceFileMatch } from '../types';

export function Composer() {
  const {
    sessions,
    activeSessionId,
    sendPrompt,
    cancelPrompt,
    setMode,
    setModel,
    setConfigOption,
    searchFiles,
  } = useChamberStore();

  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<PromptAttachment[]>([]);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionResults, setMentionResults] = useState<WorkspaceFileMatch[]>([]);
  const [mentionIndex, setMentionIndex] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const busy = Boolean(activeSession?.busy);

  // Fetch @file matches whenever mentionQuery changes
  useEffect(() => {
    if (mentionQuery === null) {
      setMentionResults([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const files = await searchFiles(mentionQuery);
      if (!cancelled) {
        setMentionResults(files);
        setMentionIndex(0);
      }
    }, 90);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mentionQuery, searchFiles]);

  const detectMention = (value: string, cursorPos: number) => {
    const before = value.slice(0, cursorPos);
    const match = /(?:^|\s)@([^\s@]*)$/.exec(before);
    if (match) {
      setMentionQuery(match[1]);
    } else {
      setMentionQuery(null);
    }
  };

  const insertFileMention = (file: WorkspaceFileMatch) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? text.length;
    const before = text.slice(0, cursor);
    const after = text.slice(cursor);
    const replacedBefore = before.replace(/@([^\s@]*)$/, `@${file.relativePath} `);
    setText(replacedBefore + after);
    setMentionQuery(null);

    if (!attachments.some((a) => a.kind === 'file' && a.path === file.absolutePath)) {
      setAttachments((prev) => [
        ...prev,
        {
          id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'file',
          name: file.relativePath,
          path: file.absolutePath,
        },
      ]);
    }
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const addImageFiles = (files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        toast.info(`暂仅支持图片附件：${file.name}`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAttachments((prev) => [
            ...prev,
            {
              id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              kind: 'image',
              name: file.name || 'clipboard-image.png',
              mimeType: file.type,
              dataUrl: reader.result as string,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      addImageFiles(imageFiles);
      toast.success(`已粘贴 ${imageFiles.length} 张图片附件`);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) {
      addImageFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if ((!trimmed && attachments.length === 0) || busy) return;
    const toSendAttachments = [...attachments];
    setText('');
    setAttachments([]);
    setMentionQuery(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await sendPrompt(trimmed || '请查看附件内容', toSendAttachments);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && mentionResults.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % mentionResults.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((i) => (i - 1 + mentionResults.length) % mentionResults.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertFileMention(mentionResults[mentionIndex]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);
    detectMention(val, e.target.selectionStart ?? val.length);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  };

  return (
    <div className="shrink-0 px-4 pt-1.5 pb-4 sm:px-6" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
      <div className="oc-chat-col relative">
        {/* @file autocomplete popover */}
        <AnimatePresence>
          {mentionQuery !== null && mentionResults.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={FRAMER_POPUP_TRANSITION}
              className="oc-floating absolute right-0 bottom-full left-0 z-30 mb-2 max-h-56 overflow-y-auto rounded-[10px] border p-1.5 text-xs"
              style={{
                backgroundColor: 'var(--popover)',
                borderColor: 'var(--oc-edge)',
              }}
            >
              <div className="mb-1 px-2 text-[10.5px] font-medium" style={{ color: 'var(--muted-foreground)' }}>
                引用工作区文件（↑↓ 选择，Enter 插入）
              </div>
              {mentionResults.map((file, idx) => (
                <button
                  key={file.absolutePath}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertFileMention(file);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors"
                  style={{
                    backgroundColor: idx === mentionIndex ? 'var(--user-bubble-bg)' : 'transparent',
                    color: 'var(--foreground)',
                  }}
                >
                  {file.isDir ? (
                    <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                  ) : (
                    <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--muted-foreground)' }} />
                  )}
                  <span className="truncate font-mono text-[12px]">{file.relativePath}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main OpenChamber Composer Card */}
        <div
          className="oc-panel-edge rounded-[11px] border transition-all focus-within:border-[var(--interactive-focus)] focus-within:shadow-[0_0_0_3px_var(--interactive-focus-ring)]"
          style={{
            backgroundColor: 'var(--sidebar)',
            borderColor: 'var(--oc-edge)',
          }}
        >
          {/* Attachment strip */}
          {attachments.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5 border-b px-3 py-2"
              style={{ borderColor: 'var(--oc-edge-muted)' }}
            >
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px]"
                  style={{
                    backgroundColor: 'var(--background)',
                    borderColor: 'var(--divider)',
                    color: 'var(--foreground)',
                  }}
                >
                  {att.kind === 'image' && att.dataUrl ? (
                    <img src={att.dataUrl} alt={att.name} className="h-4 w-4 rounded object-cover" />
                  ) : att.kind === 'image' ? (
                    <ImageIcon className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                  ) : (
                    <FileText className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                  )}
                  <span className="max-w-[180px] truncate font-mono text-[11px]">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                    className="rounded p-0.5 hover:bg-[var(--interactive-hover)]"
                    style={{ color: 'var(--muted-foreground)' }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={2}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="向 Antigravity 发送消息… 输入 @ 引用文件，Ctrl+V 粘贴截图（Enter 发送）"
            className="block w-full resize-none bg-transparent px-3.5 pt-3 pb-2 text-[14px] leading-relaxed outline-none placeholder:text-[var(--muted-foreground)]"
            style={{ color: 'var(--foreground)' }}
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) addImageFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {/* Bottom Controls Bar */}
          <div
            className="flex items-center justify-between gap-2 border-t px-2.5 py-1.5 text-xs"
            style={{ borderColor: 'var(--oc-edge-muted)' }}
          >
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              {/* Attach image & @file trigger */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-md p-1.5 transition-colors hover:bg-[var(--interactive-hover)]"
                style={{ color: 'var(--muted-foreground)' }}
                title="附加图片（支持 Ctrl+V 直接粘贴）"
              >
                <Paperclip className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = text.endsWith(' ') || !text ? `${text}@` : `${text} @`;
                  setText(next);
                  setMentionQuery('');
                  textareaRef.current?.focus();
                }}
                className="rounded-md p-1.5 transition-colors hover:bg-[var(--interactive-hover)]"
                style={{ color: 'var(--muted-foreground)' }}
                title="引用工作区文件 (@)"
              >
                <AtSign className="h-3.5 w-3.5" />
              </button>

              {(() => {
                const cfgList = (activeSession?.configOptions || []).filter(
                  (c) => Array.isArray(c.options) && c.options.length > 0
                );
                const hasCfgMode = cfgList.some((c) => c.category === 'mode' || c.id === 'mode');
                const hasCfgModel = cfgList.some((c) => c.category === 'model' || c.id === 'model');

                return (
                  <>
                    {/* Legacy Mode selector (only if not duplicated in configOptions) */}
                    {activeSession && !hasCfgMode && activeSession.availableModes.length > 0 && (
                      <select
                        value={activeSession.currentModeId || ''}
                        onChange={(e) => void setMode(e.target.value)}
                        className="rounded-md border px-2 py-1 text-[11.5px] outline-none"
                        style={{
                          backgroundColor: 'var(--background)',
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

                    {/* Legacy Model selector (only if not duplicated in configOptions) */}
                    {activeSession && !hasCfgModel && activeSession.availableModels.length > 0 && (
                      <select
                        value={activeSession.currentModelId || ''}
                        onChange={(e) => void setModel(e.target.value)}
                        className="max-w-[190px] truncate rounded-md border px-2 py-1 text-[11.5px] outline-none"
                        style={{
                          backgroundColor: 'var(--background)',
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

                    {/* Deduplicated ACP config options (Model / Thinking Level / Mode) */}
                    {cfgList.map((cfg) => {
                      const compactLabel =
                        cfg.category === 'model' ||
                        cfg.id === 'model' ||
                        cfg.category === 'mode' ||
                        cfg.id === 'mode';
                      return (
                        <select
                          key={cfg.id}
                          value={cfg.currentValue || ''}
                          onChange={(e) => void setConfigOption(cfg.id, e.target.value)}
                          className="max-w-[185px] truncate rounded-md border px-2 py-1 text-[11.5px] outline-none"
                          style={{
                            backgroundColor: 'var(--background)',
                            borderColor: 'var(--divider)',
                            color: 'var(--fg-secondary)',
                          }}
                          title={cfg.description || cfg.name}
                        >
                          {cfg.options!.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {compactLabel ? opt.name : `${cfg.name}: ${opt.name}`}
                            </option>
                          ))}
                        </select>
                      );
                    })}
                  </>
                );
              })()}
            </div>

            <div className="flex items-center gap-1.5">
              {/* OpenChamber Dictation placeholder button */}
              <button
                type="button"
                onClick={() => toast.info('语音听写为外观占位入口，待后续指令接入')}
                className="rounded-md p-1.5 transition-colors hover:bg-[var(--interactive-hover)]"
                style={{ color: 'var(--muted-foreground)' }}
                title="语音听写（占位）"
              >
                <Mic className="h-3.5 w-3.5" />
              </button>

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
                  disabled={!text.trim() && attachments.length === 0}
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
