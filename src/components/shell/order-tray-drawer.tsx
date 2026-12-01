'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { computeUnitPriceCents, formatCents } from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';

interface OrderTrayDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function OrderTrayDrawer({ open, onClose }: OrderTrayDrawerProps) {
  const router = useRouter();
  const {
    tray,
    specimens,
    updateTrayItem,
    removeFromTray,
    clearTray,
  } = useAppStore();

  if (!open) return null;

  const enriched = tray
    .map((item) => {
      const spec = specimens.find((s) => s.id === item.specimenId);
      if (!spec) return null;
      const unitCents = computeUnitPriceCents(spec.priceCents, item.nodeGrade);
      return { ...item, spec, unitCents };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotalCents = enriched.reduce(
    (sum, item) => sum + item.unitCents * item.quantity,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Draft Order Tray"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[var(--accent-lime)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Order Draft Tray
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tray"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
          {enriched.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Your order tray is empty
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Add products from Catalog or build an order directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push('/catalog');
                }}
                className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
              >
                Browse Products
              </button>
            </div>
          ) : (
            enriched.map((item) => {
              const chosenSpecies = item.species ?? 'Monstera';
              const match = {
                nodeGrade: item.nodeGrade,
                species: chosenSpecies,
              };
              return (
              <div
                key={`${item.specimenId}-${chosenSpecies}-${item.nodeGrade}`}
                className="flex gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--card-photo-bg)]">
                  <Image
                    src={item.spec.imageUrl}
                    alt={item.spec.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {item.spec.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromTray(item.specimenId, match)}
                      aria-label={`Remove ${item.spec.name}`}
                      className="text-[var(--text-muted)] hover:text-[var(--status-coral)] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {chosenSpecies} · {item.nodeGrade} · {item.rootingMedium}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-pill)] px-2 py-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1
                            ? updateTrayItem(
                                item.specimenId,
                                {
                                  quantity: item.quantity - 1,
                                },
                                match
                              )
                            : removeFromTray(item.specimenId, match)
                        }
                        aria-label="Decrease quantity"
                        className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-medium tabular-nums min-w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateTrayItem(
                            item.specimenId,
                            {
                              quantity: item.quantity + 1,
                            },
                            match
                          )
                        }
                        aria-label="Increase quantity"
                        className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatCents(item.unitCents * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

        {enriched.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--text-secondary)]">
                Estimated Subtotal
              </span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {formatCents(subtotalCents)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearTray}
                className="rounded-full border border-[var(--border-strong)] px-4 py-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push('/orders/new');
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
              >
                Continue to Order Form
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
