import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { FRAMER_EXIT_TRANSITION, FRAMER_POPUP_TRANSITION } from '../../lib/motion/springs';

export interface ComposerSelectOption {
  value: string;
  label: string;
  description?: string;
}

interface ComposerSelectProps {
  value: string;
  options: ComposerSelectOption[];
  prefix?: string;
  title?: string;
  maxWidthClass?: string;
  onChange: (value: string) => void;
}

export function ComposerSelect({
  value,
  options,
  prefix,
  title,
  maxWidthClass = 'max-w-[195px]',
  onChange,
}: ComposerSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const idx = Math.max(
      0,
      options.findIndex((o) => o.value === value)
    );
    setActiveIdx(idx);

    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + options.length) % options.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = options[activeIdx];
        if (chosen) {
          onChange(chosen.value);
          setOpen(false);
        }
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, options, value, activeIdx, onChange]);

  if (!selected) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        title={title}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11.5px] font-medium transition-colors ${maxWidthClass}`}
        style={{
          backgroundColor: open ? 'var(--user-bubble-bg)' : 'var(--background)',
          borderColor: open ? 'var(--primary-muted)' : 'var(--divider)',
          color: open ? 'var(--foreground)' : 'var(--fg-secondary)',
        }}
      >
        <span className="truncate">
          {prefix ? `${prefix}: ${selected.label}` : selected.label}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={FRAMER_POPUP_TRANSITION}
          className="inline-flex shrink-0"
          style={{ color: 'var(--muted-foreground)' }}
        >
          <ChevronDown className="h-3 w-3" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97, transition: FRAMER_EXIT_TRANSITION }}
            transition={FRAMER_POPUP_TRANSITION}
            style={{
              transformOrigin: 'bottom left',
              backgroundColor: 'var(--popover)',
              borderColor: 'var(--oc-edge)',
            }}
            className="oc-floating absolute bottom-full left-0 z-40 mb-1.5 max-h-64 min-w-[210px] max-w-[300px] overflow-y-auto rounded-[10px] border p-1"
          >
            {title && (
              <div
                className="px-2 py-1 text-[10.5px] font-medium uppercase tracking-wider"
                style={{ color: 'var(--muted-foreground)' }}
              >
                {title}
              </div>
            )}
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === activeIdx;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors"
                  style={{
                    backgroundColor: isHighlighted ? 'var(--user-bubble-bg)' : 'transparent',
                    color: 'var(--foreground)',
                  }}
                >
                  <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                    {isSelected && <Check className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium">{opt.label}</span>
                    {opt.description && (
                      <span
                        className="mt-0.5 block line-clamp-2 text-[11px] leading-snug"
                        style={{ color: 'var(--muted-foreground)' }}
                      >
                        {opt.description}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
