import { useEffect, useState } from 'react';
import { Brain, ChevronDown, ChevronRight } from 'lucide-react';

interface ThinkingBlockProps {
  text: string;
  streaming?: boolean;
}

export function ThinkingBlock({ text, streaming }: ThinkingBlockProps) {
  const [open, setOpen] = useState(Boolean(streaming));

  useEffect(() => {
    if (streaming) setOpen(true);
  }, [streaming]);

  return (
    <div
      className="my-2 rounded-lg border text-xs transition-colors"
      style={{
        borderColor: 'var(--tool-border)',
        backgroundColor: 'var(--subtle-bg)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--hover-bg)]"
        style={{ color: 'var(--fg-muted)' }}
      >
        {open ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
        <Brain className="h-3.5 w-3.5 shrink-0" />
        <span className="font-medium">{streaming ? '正在思考…' : '思考过程'}</span>
        <span className="ml-auto font-mono text-[11px] opacity-75">{text.length} 字</span>
      </button>
      {open && (
        <div
          className="max-h-72 overflow-y-auto whitespace-pre-wrap border-t px-3 py-2 font-mono text-[12px] leading-relaxed"
          style={{
            borderColor: 'var(--tool-border)',
            color: 'var(--fg-muted)',
          }}
        >
          {text}
        </div>
      )}
    </div>
  );
}
