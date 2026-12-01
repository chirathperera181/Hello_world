'use client';

import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/shell/app-header';
import { CommandSearchModal } from '@/components/shell/command-search-modal';
import { OrderTrayDrawer } from '@/components/shell/order-tray-drawer';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <AppHeader
        onOpenSearch={() => setSearchOpen(true)}
        onOpenTray={() => setTrayOpen(true)}
      />

      <main className="flex-1 mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
      <OrderTrayDrawer
        open={trayOpen}
        onClose={() => setTrayOpen(false)}
      />
    </div>
  );
}
