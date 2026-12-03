// Ported from btriapitsyn/openchamber (MIT License) — packages/ui/src/lib/motion/springs.ts

export type SpringSpec = {
  duration: number;
  bounce: number;
};

export const MOTION_SPRINGS = {
  popup: { duration: 0.24, bounce: 0.08 },
  layout: { duration: 0.2, bounce: 0 },
} as const satisfies Record<string, SpringSpec>;

export const FRAMER_LAYOUT_TRANSITION = {
  type: 'spring' as const,
  visualDuration: MOTION_SPRINGS.layout.duration,
  bounce: MOTION_SPRINGS.layout.bounce,
};

export const FRAMER_POPUP_TRANSITION = {
  type: 'spring' as const,
  visualDuration: MOTION_SPRINGS.popup.duration,
  bounce: MOTION_SPRINGS.popup.bounce,
};

export const FRAMER_EXIT_TRANSITION = {
  duration: 0.11,
  ease: [0.4, 0, 1, 1] as const,
};
