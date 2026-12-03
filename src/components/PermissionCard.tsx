import { ShieldAlert } from 'lucide-react';
import type { PendingPermission } from '../types';

interface PermissionCardProps {
  permission: PendingPermission;
  onResolve: (requestId: string, optionId: string | null) => void;
}

export function PermissionCard({ permission, onResolve }: PermissionCardProps) {
  return (
    <div
      className="my-3 rounded-lg border p-3 text-xs"
      style={{
        borderColor: 'var(--status-warning)',
        backgroundColor: 'var(--status-warning-bg)',
      }}
    >
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--status-warning)' }} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold" style={{ color: 'var(--fg)' }}>
            权限确认：{permission.title}
          </div>
          {permission.description && (
            <div className="mt-0.5" style={{ color: 'var(--fg-muted)' }}>
              类型：{permission.description}
            </div>
          )}
          {permission.rawInput !== undefined && (
            <pre
              className="mt-2 max-h-36 overflow-auto rounded border p-2 font-mono text-[11px]"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--divider)',
                color: 'var(--fg-secondary)',
              }}
            >
              {typeof permission.rawInput === 'string'
                ? permission.rawInput
                : JSON.stringify(permission.rawInput, null, 2)}
            </pre>
          )}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {permission.options.map((opt) => {
              const isReject = opt.kind?.includes('reject') || opt.optionId.includes('reject');
              const isAllow = opt.kind?.includes('allow') || opt.optionId.includes('allow');
              return (
                <button
                  key={opt.optionId}
                  type="button"
                  onClick={() => onResolve(permission.requestId, opt.optionId)}
                  className="rounded-md px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-90"
                  style={
                    isAllow
                      ? { backgroundColor: 'var(--primary)', color: '#ffffff' }
                      : isReject
                        ? {
                            backgroundColor: 'var(--bg)',
                            color: 'var(--status-error)',
                            border: '1px solid var(--border)',
                          }
                        : {
                            backgroundColor: 'var(--bg)',
                            color: 'var(--fg)',
                            border: '1px solid var(--border)',
                          }
                  }
                >
                  {opt.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onResolve(permission.requestId, null)}
              className="rounded-md px-2 py-1 text-xs transition-colors hover:bg-[var(--hover-bg)]"
              style={{ color: 'var(--fg-muted)' }}
            >
              取消
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
