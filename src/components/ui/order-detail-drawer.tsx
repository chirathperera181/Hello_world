'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Droplets,
  ExternalLink,
  MapPin,
  RotateCcw,
  Ruler,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Thermometer,
  X,
} from 'lucide-react';
import {
  formatCents,
  formatDateTime,
  formatShortDate,
  getNextPropagationStage,
  getStageInfo,
  STAGE_MAP,
  THERMAL_OPTIONS,
} from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';
import { StageBadge, StageSegmentedBar } from '@/components/ui/stage-progress';
import type { Order } from '@/types/propagation';

interface OrderDetailDrawerProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderDetailDrawer({ order, onClose }: OrderDetailDrawerProps) {
  const router = useRouter();
  const {
    settings,
    advanceOrderStage,
    toggleOrderHold,
    cancelOrder,
    reorderToTray,
  } = useAppStore();

  if (!order) return null;

  const info = getStageInfo(order.status);
  const nextStage = getNextPropagationStage(order.status);
  const latestEvent = order.events[order.events.length - 1];
  const thermalInfo = THERMAL_OPTIONS[order.thermalProtection];

  const handleReorder = () => {
    reorderToTray(order.id);
    onClose();
    router.push('/orders/new');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${order.orderNumber} details`}
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-full w-full max-w-xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
              {order.orderNumber}
            </span>
            <StageBadge status={order.status} frostHold={order.frostHoldActive} />
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/orders/${order.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
            >
              Full Telemetry
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Progress header */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  Current Biological Stage
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[var(--text-primary)]">
                  {info.label}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {info.description}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="font-display text-2xl text-[var(--accent-lime)] tabular-nums">
                  {info.progressPct}%
                </span>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Est. ship {formatShortDate(order.estimatedShipDate)}
                </p>
              </div>
            </div>

            <StageSegmentedBar status={order.status} />

            {/* Live simulator action when enabled */}
            {settings.nurserySimulatorMode && nextStage && (
              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                  Lab Preview Mode
                </span>
                <button
                  type="button"
                  onClick={() => advanceOrderStage(order.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
                >
                  Advance to {STAGE_MAP[nextStage].shortLabel}
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Environmental Telemetry */}
          {latestEvent && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <Thermometer className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                  Chamber
                </div>
                <p className="mt-1 text-base font-semibold text-[var(--text-primary)] tabular-nums">
                  {latestEvent.chamberTempF}°F
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <Droplets className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                  Humidity
                </div>
                <p className="mt-1 text-base font-semibold text-[var(--text-primary)] tabular-nums">
                  {latestEvent.humidityPct}% RH
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <Ruler className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                  Root Mass
                </div>
                <p className="mt-1 text-base font-semibold text-[var(--text-primary)] tabular-nums">
                  {latestEvent.rootLengthMm} mm
                </p>
              </div>
            </div>
          )}

          {/* Products */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Products ({order.items.length})
            </h3>
            <div className="space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--card-photo-bg)]">
                    <Image
                      src={item.imageUrl}
                      alt={item.specimenName}
                      fill
                      sizes="112px"
                      loading="eager"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {item.specimenName}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {item.quantity}x · {item.genus} · {item.nodeGrade} · {item.rootingMedium}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatCents(item.unitPriceCents * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Lab & Transit Timeline
            </h3>
            <div className="space-y-3 border-l border-[var(--border-strong)] ml-2 pl-4">
              {[...order.events].reverse().map((ev, index) => (
                <div key={ev.id} className="relative">
                  <span
                    className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-canvas)] ${
                      index === 0
                        ? 'bg-[var(--accent-lime)]'
                        : 'bg-[var(--text-muted)]'
                    }`}
                  />
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {ev.title}
                    </p>
                    <span className="text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
                      {formatDateTime(ev.recordedAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {ev.notes}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Destination & Thermal */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <MapPin className="h-3.5 w-3.5" />
                {order.shippingAddress.label}
              </span>
              <span className="text-[var(--text-primary)] font-medium">
                {order.deliveryWindow}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {order.shippingAddress.recipientName} · {order.shippingAddress.line1},{' '}
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
            </p>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">
                Thermal Shield: {thermalInfo.label}
              </span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                Total {formatCents(order.totalCents)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <>
                <button
                  type="button"
                  onClick={() => toggleOrderHold(order.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                >
                  <Snowflake className="h-3.5 w-3.5" />
                  {order.frostHoldActive ? 'Release Hold' : 'Frost Hold'}
                </button>
                <button
                  type="button"
                  onClick={() => cancelOrder(order.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-coral)]/40 px-3.5 py-2 text-xs font-medium text-[var(--status-coral)] hover:bg-[var(--status-coral)]/10 transition-colors"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={handleReorder}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill)] border border-[var(--border-strong)] hover:border-[var(--accent-lime)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reorder Mix
          </button>
        </div>
      </div>
    </div>
  );
}
