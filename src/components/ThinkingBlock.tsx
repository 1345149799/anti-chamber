import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Brain, ChevronDown, ChevronRight } from 'lucide-react';
import { FRAMER_LAYOUT_TRANSITION } from '../lib/motion/springs';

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
      className="my-2 overflow-hidden rounded-[8px] border text-xs"
      style={{
        borderColor: 'var(--tool-border)',
        backgroundColor: 'var(--subtle)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--interactive-hover)]"
        style={{ color: 'var(--muted-foreground)' }}
      >
        {open ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
        <Brain className="h-3.5 w-3.5 shrink-0" style={{ color: streaming ? 'var(--primary)' : undefined }} />
        <span className="font-medium">{streaming ? '正在推理…' : '思考过程'}</span>
        <span className="ml-auto font-mono text-[11px] tabular-nums opacity-75">{text.length} 字</span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={FRAMER_LAYOUT_TRANSITION}
            className="overflow-hidden"
          >
            <div
              className="max-h-72 overflow-y-auto whitespace-pre-wrap border-t px-3 py-2 font-mono text-[12px] leading-relaxed"
              style={{
                borderColor: 'var(--tool-border)',
                color: 'var(--muted-foreground)',
              }}
            >
              {text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
