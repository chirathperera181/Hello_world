'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import { formatCents, getStageInfo } from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function CommandSearchModal({ open, onClose }: CommandSearchModalProps) {
  const router = useRouter();
  const { specimens, orders } = useAppStore();
  const [query, setQuery] = useState('');

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuery('');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const normalized = query.trim().toLowerCase();

  const matchedSpecimens = useMemo(() => {
    if (!normalized) return specimens.slice(0, 4);
    return specimens.filter(
      (s) =>
        s.name.toLowerCase().includes(normalized) ||
        s.stand.toLowerCase().includes(normalized) ||
        s.sku.toLowerCase().includes(normalized)
    );
  }, [normalized, specimens]);

  const matchedOrders = useMemo(() => {
    if (!normalized) return orders.slice(0, 3);
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(normalized) ||
        o.items.some((i) => i.specimenName.toLowerCase().includes(normalized)) ||
        o.shippingAddress.city.toLowerCase().includes(normalized)
    );
  }, [normalized, orders]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm pt-20 px-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, category, order #NH-26100, or destination..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close search"
            className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] px-1">
              Orders ({matchedOrders.length})
            </p>
            {matchedOrders.length === 0 ? (
              <p className="px-2 py-2 text-xs text-[var(--text-muted)]">
                No matching orders.
              </p>
            ) : (
              matchedOrders.map((order) => {
                const info = getStageInfo(order.status);
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => {
                      handleClose();
                      router.push(`/orders/${order.id}`);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-[var(--text-primary)]">
                        {order.orderNumber}{' '}
                        <span className="font-sans font-normal text-[var(--text-secondary)]">
                          · {order.items[0]?.specimenName}
                        </span>
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {info.label} ({info.progressPct}%) · {order.shippingAddress.city}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                  </button>
                );
              })
            )}
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] px-1">
              Products ({matchedSpecimens.length})
            </p>
            {matchedSpecimens.map((spec) => (
              <button
                key={spec.id}
                type="button"
                onClick={() => {
                  handleClose();
                  router.push(`/catalog?q=${encodeURIComponent(spec.name)}`);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--bg-surface-hover)] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[var(--card-photo-bg)]">
                    <Image
                      src={spec.imageUrl}
                      alt={spec.name}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {spec.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {spec.stageAvailable} · Water Culture
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[var(--accent-lime)] tabular-nums shrink-0">
                  {formatCents(spec.priceCents)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
