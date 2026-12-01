import { Suspense } from 'react';
import { AppShell } from '@/components/shell/app-shell';
import { AppStoreProvider } from '@/lib/store/app-store';
import { loadPortalSnapshot } from '@/lib/supabase/portal-data';

async function AuthenticatedPortal({
  children,
}: {
  children: React.ReactNode;
}) {
  const snapshot = await loadPortalSnapshot();
  return (
    <AppStoreProvider initialSnapshot={snapshot}>
      <AppShell>{children}</AppShell>
    </AppStoreProvider>
  );
}

function PortalLoadingFallback() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]" />
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-8 w-56 rounded-xl bg-[var(--bg-surface)] animate-pulse" />
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<PortalLoadingFallback />}>
      <AuthenticatedPortal>{children}</AuthenticatedPortal>
    </Suspense>
  );
}
