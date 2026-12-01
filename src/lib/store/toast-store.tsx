'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'lime' | 'neutral' | 'amber' | 'coral';
}

interface ToastContextValue {
  toasts: ToastMessage[];
  notify: (
    title: string,
    description?: string,
    tone?: ToastMessage['tone']
  ) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (
      title: string,
      description?: string,
      tone: ToastMessage['tone'] = 'lime'
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const value = useMemo(
    () => ({ toasts, notify, dismissToast }),
    [toasts, notify, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
