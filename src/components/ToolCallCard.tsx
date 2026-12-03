import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Loader2,
  Terminal,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { ToolCallBlock } from '../types';

interface ToolCallCardProps {
  tool: ToolCallBlock;
}

function formatJson(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'string') return val;
  try {
    return JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
}

export function ToolCallCard({ tool }: ToolCallCardProps) {
  const [open, setOpen] = useState(Boolean(tool.diff));

  const StatusIcon =
    tool.status === 'completed'
      ? CheckCircle2
      : tool.status === 'failed'
        ? XCircle
        : Loader2;

  const statusColor =
    tool.status === 'completed'
      ? 'var(--status-success)'
      : tool.status === 'failed'
        ? 'var(--status-error)'
        : 'var(--primary)';

  const KindIcon =
    tool.toolKind === 'execute'
      ? Terminal
      : tool.toolKind === 'edit' || tool.toolKind === 'read'
        ? FileCode2
        : Wrench;

  const inputStr = formatJson(tool.rawInput);
  const outputStr = tool.content || formatJson(tool.rawOutput);
  const hasDetails = Boolean(inputStr || outputStr || tool.diff);

  return (
    <div
      className="my-1.5 overflow-hidden rounded-lg border text-xs"
      style={{
        borderColor: 'var(--tool-border)',
        backgroundColor: 'var(--elevated-bg)',
      }}
    >
      <button
        type="button"
        disabled={!hasDetails}
        onClick={() => hasDetails && setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--hover-bg)] disabled:cursor-default"
      >
        {hasDetails ? (
          open ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--fg-muted)' }} />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--fg-muted)' }} />
          )
        ) : (
          <span className="w-3.5 shrink-0" />
        )}

        <KindIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--fg-muted)' }} />
        <span className="truncate font-medium" style={{ color: 'var(--fg)' }}>
          {tool.title}
        </span>

        {tool.toolKind && (
          <span
            className="rounded px-1.5 py-0.5 font-mono text-[10px]"
            style={{
              backgroundColor: 'var(--bg)',
              color: 'var(--fg-muted)',
              border: '1px solid var(--tool-border)',
            }}
          >
            {tool.toolKind}
          </span>
        )}

        <StatusIcon
          className={`ml-auto h-3.5 w-3.5 shrink-0 ${tool.status === 'in_progress' || tool.status === 'pending' ? 'animate-spin' : ''}`}
          style={{ color: statusColor }}
        />
      </button>

      {open && hasDetails && (
        <div
          className="space-y-2 border-t px-3 py-2 font-mono text-[11.5px]"
          style={{
            borderColor: 'var(--tool-border)',
            backgroundColor: 'var(--code-bg)',
          }}
        >
          {tool.diff && (
            <div className="space-y-1">
              {tool.diff.path && (
                <div className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
                  {tool.diff.path}
                </div>
              )}
              <div className="max-h-64 overflow-auto rounded border" style={{ borderColor: 'var(--divider)' }}>
                {tool.diff.oldText && (
                  <pre
                    className="m-0 whitespace-pre-wrap px-2.5 py-1.5"
                    style={{
                      backgroundColor: 'var(--diff-removed-bg)',
                      color: 'var(--diff-removed-fg)',
                    }}
                  >
                    {tool.diff.oldText
                      .split('\n')
                      .map((l) => `- ${l}`)
                      .join('\n')}
                  </pre>
                )}
                {tool.diff.newText && (
                  <pre
                    className="m-0 whitespace-pre-wrap px-2.5 py-1.5"
                    style={{
                      backgroundColor: 'var(--diff-added-bg)',
                      color: 'var(--diff-added-fg)',
                    }}
                  >
                    {tool.diff.newText
                      .split('\n')
                      .map((l) => `+ ${l}`)
                      .join('\n')}
                  </pre>
                )}
              </div>
            </div>
          )}

          {inputStr && (
            <div>
              <div className="mb-1 text-[10.5px] uppercase tracking-wider" style={{ color: 'var(--fg-muted)' }}>
                Input
              </div>
              <pre
                className="m-0 max-h-48 overflow-auto whitespace-pre-wrap rounded p-2"
                style={{
                  backgroundColor: 'var(--elevated-bg)',
                  color: 'var(--fg-secondary)',
                }}
              >
                {inputStr}
              </pre>
            </div>
          )}

          {outputStr && (
            <div>
              <div className="mb-1 text-[10.5px] uppercase tracking-wider" style={{ color: 'var(--fg-muted)' }}>
                Output
              </div>
              <pre
                className="m-0 max-h-56 overflow-auto whitespace-pre-wrap rounded p-2"
                style={{
                  backgroundColor: 'var(--elevated-bg)',
                  color: 'var(--fg)',
                }}
              >
                {outputStr}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
