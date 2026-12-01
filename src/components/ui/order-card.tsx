'use client';

import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import {
  formatCents,
  formatShortDate,
  getStageInfo,
} from '@/lib/propagation/stages';
import { StageSegmentedBar } from '@/components/ui/stage-progress';
import type { Order } from '@/types/propagation';

interface OrderCardProps {
  order: Order;
  compact?: boolean;
  onSelect: (order: Order) => void;
}

export function OrderCard({ order, compact = false, onSelect }: OrderCardProps) {
  const leadItem = order.items[0];
  const stageInfo = getStageInfo(order.status);
  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <article
      onClick={() => onSelect(order)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(order);
        }
      }}
      className="group cursor-pointer rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] transition-all overflow-hidden focus:outline-none focus:ring-2 focus:ring-[var(--accent-lime)]/60"
    >
      {/* Top studio chamber frame (1:1 aspect preserves full plant & glass silhouette) */}
      <div
        className={`relative w-full bg-[var(--card-photo-bg)] overflow-hidden ${
          compact ? 'aspect-[5/4]' : 'aspect-square'
        }`}
      >
        {leadItem && (
          <Image
            src={leadItem.imageUrl}
            alt={leadItem.specimenName}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}

        <span className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md group-hover:bg-[var(--accent-lime)] group-hover:border-[var(--accent-lime)] group-hover:text-[var(--accent-ink)] transition-colors">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Body with segmented propagation pipeline & 3-line metadata */}
      <div className={compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'}>
        <StageSegmentedBar status={order.status} compact={compact} />

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-medium text-[var(--text-secondary)]">
              {order.orderNumber} · {totalUnits}{' '}
              {totalUnits === 1 ? 'product' : 'products'}
            </span>
            <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              Est. {formatShortDate(order.estimatedShipDate)}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
              {formatCents(order.totalCents)}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {stageInfo.label}
            </span>
          </div>

          <p className="text-sm font-medium text-[var(--text-primary)]/90 truncate">
            {leadItem?.specimenName}
            {order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}
          </p>
        </div>
      </div>
    </article>
  );
}
