'use client';

import { X, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { useToast } from '@/lib/store/toast-store';

export function ToastRegion() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'coral' ? (
            <AlertTriangle className="h-4 w-4 text-[var(--status-coral)] shrink-0" />
          ) : toast.tone === 'amber' ? (
            <AlertTriangle className="h-4 w-4 text-[var(--status-amber)] shrink-0" />
          ) : toast.tone === 'lime' ? (
            <CheckCircle2 className="h-4 w-4 text-[var(--accent-lime)] shrink-0" />
          ) : (
            <Sparkles className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-4 py-3 shadow-2xl"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--text-primary)] leading-snug">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
