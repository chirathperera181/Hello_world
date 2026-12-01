'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Heart, ShoppingBag } from 'lucide-react';
import { useAppStore } from '@/lib/store/app-store';
import { SpecimenCard } from '@/components/ui/specimen-card';

export default function SavedSpecimensPage() {
  const router = useRouter();
  const {
    specimens,
    savedIds,
    settings,
    toggleSaved,
    toggleRestockAlert,
    addToTray,
  } = useAppStore();

  const savedSpecimens = specimens.filter((s) => savedIds.includes(s.id));

  const moveAllToOrder = () => {
    savedSpecimens.forEach((s) =>
      addToTray({
        specimenId: s.id,
        species: 'Monstera',
        quantity: 1,
        nodeGrade: 'Rooted Cut',
        rootingMedium: 'Water Culture',
      })
    );
    router.push('/orders/new');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Home <span className="mx-1.5 text-[var(--text-muted)]">·</span>{' '}
            Saved Watchlist
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Saved Products
          </h1>
        </div>

        {savedSpecimens.length > 0 && (
          <button
            type="button"
            onClick={moveAllToOrder}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Order All ({savedSpecimens.length})
          </button>
        )}
      </div>

      {savedSpecimens.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 px-6 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
            <Heart className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No saved products yet
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Heart products in the catalog to monitor drops and stock.
          </p>
          <Link
            href="/catalog"
            className="inline-block rounded-full bg-[var(--accent-lime)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)]"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedSpecimens.map((spec) => {
            const alertActive = settings.restockAlertIds.includes(spec.id);
            return (
              <div key={spec.id} className="space-y-3">
                <SpecimenCard
                  specimen={spec}
                  saved={true}
                  onToggleSaved={toggleSaved}
                  onAddToTray={(s) =>
                    addToTray({
                      specimenId: s.id,
                      species: 'Monstera',
                      quantity: 1,
                      nodeGrade: 'Rooted Cut',
                      rootingMedium: s.rootingMedium,
                    })
                  }
                  onInspect={() => router.push(`/catalog?q=${encodeURIComponent(spec.name)}`)}
                />
                <button
                  type="button"
                  onClick={() => toggleRestockAlert(spec.id)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-full border py-1.5 text-xs font-medium transition-colors ${
                    alertActive
                      ? 'border-[var(--accent-lime)] text-[var(--accent-lime)] bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bell className="h-3 w-3" />
                  {alertActive
                    ? 'Drop & Restock Alerts On'
                    : 'Enable Restock Alert'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
