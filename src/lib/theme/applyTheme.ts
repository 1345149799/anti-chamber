import type { ThemeMode, UiFontWeight } from '../../types';
import { getThemePreset, type OpenChamberThemePreset } from './presets';

const FONT_STACKS: Record<string, string> = {
  'noto-sans': '"Noto Sans SC", "Noto Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  inter: '"Inter", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  system: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", sans-serif',
  mono: 'var(--font-mono)',
};

const WEIGHT_MAP: Record<UiFontWeight, number> = {
  regular: 400,
  balanced: 450,
  medium: 500,
};

export function resolveVariant(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyOpenChamberTheme(opts: {
  themeMode: ThemeMode;
  lightThemeId: string;
  darkThemeId: string;
  uiFont?: string;
  monoFont?: string;
  uiFontWeight?: UiFontWeight;
  chatWidth?: 'normal' | 'wider';
  compact?: boolean;
}): OpenChamberThemePreset {
  const variant = resolveVariant(opts.themeMode);
  const themeId = variant === 'dark' ? opts.darkThemeId : opts.lightThemeId;
  const preset = getThemePreset(themeId, variant);
  const root = document.documentElement;

  root.classList.add('oc-theme-switching');
  root.classList.toggle('dark', variant === 'dark');
  root.style.colorScheme = variant;
  root.setAttribute('data-theme-id', preset.id);
  root.setAttribute('data-chat-width', opts.chatWidth === 'wider' ? 'wider' : 'normal');
  root.style.setProperty('--padding-scale', opts.compact === false ? '1.1' : '1');

  const c = preset.colors;
  const vars: Record<string, string> = {
    '--background': c.surface.background,
    '--foreground': c.surface.foreground,
    '--fg-secondary': `color-mix(in oklab, ${c.surface.foreground} 78%, ${c.surface.mutedForeground})`,
    '--muted': c.surface.muted,
    '--muted-foreground': c.surface.mutedForeground,
    '--elevated': c.surface.elevated,
    '--subtle': c.surface.subtle || c.surface.muted,

    '--sidebar': c.surface.muted,
    '--sidebar-foreground': c.surface.foreground,
    '--sidebar-border': c.interactive.border,

    '--card': c.surface.elevated,
    '--card-foreground': c.surface.foreground,
    '--popover': c.surface.background,
    '--popover-foreground': c.surface.foreground,

    '--primary': c.primary.base,
    '--primary-hover': c.primary.hover || c.primary.base,
    '--primary-active': c.primary.active || c.primary.base,
    '--primary-muted': c.primary.muted || `${c.primary.base}66`,

    '--interactive-border': c.interactive.border,
    '--border': c.interactive.border,
    '--interactive-border-hover': c.interactive.borderHover || c.interactive.border,
    '--interactive-selection': c.interactive.selection,
    '--interactive-focus': c.interactive.focus || c.primary.base,
    '--interactive-focus-ring': c.interactive.focusRing || `${c.primary.base}40`,
    '--interactive-hover': c.interactive.hover || (variant === 'dark' ? '#ffffff0f' : '#0000000a'),
    '--interactive-active': c.interactive.active || (variant === 'dark' ? '#ffffff1a' : '#00000014'),

    '--divider': c.chat?.divider || c.interactive.border,
    '--chat-bg': c.chat?.background || c.surface.background,
    '--user-bubble-bg': c.chat?.userMessageBackground || c.surface.subtle || c.surface.elevated,

    '--link': c.markdown?.link || c.primary.base,
    '--link-hover': c.markdown?.linkHover || c.primary.hover || c.primary.base,
    '--inline-code': c.markdown?.inlineCode || c.syntax.base.string,
    '--inline-code-bg': c.markdown?.inlineCodeBackground || c.syntax.base.background,
    '--code-bg': c.syntax.base.background,
    '--quote': c.markdown?.blockquote || c.surface.mutedForeground,
    '--quote-border': c.markdown?.blockquoteBorder || c.chat?.divider || c.interactive.border,

    '--tool-border': c.tools?.border || c.interactive.border,
    '--diff-added-bg': c.tools?.edit?.addedBackground || c.syntax.highlights?.diffAddedBackground || 'rgba(7,125,24,0.16)',
    '--diff-added-fg': c.syntax.highlights?.diffAdded || c.status.success,
    '--diff-removed-bg': c.tools?.edit?.removedBackground || c.syntax.highlights?.diffRemovedBackground || 'rgba(206,6,6,0.15)',
    '--diff-removed-fg': c.syntax.highlights?.diffRemoved || c.status.error,

    '--status-success': c.status.success,
    '--status-success-bg': c.status.successBackground || `color-mix(in srgb, ${c.status.success} 14%, transparent)`,
    '--status-warning': c.status.warning,
    '--status-warning-bg': c.status.warningBackground || `color-mix(in srgb, ${c.status.warning} 15%, transparent)`,
    '--status-error': c.status.error,
    '--status-error-bg': c.status.errorBackground || `color-mix(in srgb, ${c.status.error} 14%, transparent)`,
    '--status-info': c.status.info,
    '--status-info-bg': c.status.infoBackground || `color-mix(in srgb, ${c.status.info} 14%, transparent)`,

    // Syntax Highlight.js token variables
    '--syn-comment': c.syntax.base.comment,
    '--syn-keyword': c.syntax.base.keyword,
    '--syn-string': c.syntax.base.string,
    '--syn-number': c.syntax.base.number,
    '--syn-function': c.syntax.base.function,
    '--syn-variable': c.syntax.base.variable,
    '--syn-type': c.syntax.base.type,
    '--syn-operator': c.syntax.base.operator,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }

  const monoName = (opts.monoFont || 'Maple Mono NF CN').trim();
  root.style.setProperty(
    '--font-mono',
    `"${monoName}", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
  );
  const uiFontKey = opts.uiFont || 'noto-sans';
  root.style.setProperty('--font-sans', FONT_STACKS[uiFontKey] || FONT_STACKS['noto-sans']);
  root.style.setProperty(
    '--ui-regular-font-weight',
    String(WEIGHT_MAP[opts.uiFontWeight || 'balanced'] ?? 450)
  );

  try {
    localStorage.setItem('antichamber.themeMode', opts.themeMode);
    localStorage.setItem('antichamber.bg', c.surface.background);
    localStorage.setItem('antichamber.fg', c.surface.foreground);
  } catch {
    // ignore
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.classList.remove('oc-theme-switching'));
  });

  return preset;
}
