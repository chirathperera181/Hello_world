'use client';

import { Suspense, use } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  MapPin,
  Printer,
  RotateCcw,
  Ruler,
  Snowflake,
  Thermometer,
} from 'lucide-react';
import {
  formatCents,
  formatDateTime,
  formatShortDate,
  getNextPropagationStage,
  getStageInfo,
  PROPAGATION_PIPELINE,
  STAGE_MAP,
  THERMAL_OPTIONS,
} from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';
import { StageBadge } from '@/components/ui/stage-progress';

function OrderDetailView({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const {
    orders,
    specimens,
    settings,
    advanceOrderStage,
    toggleOrderHold,
    reorderToTray,
  } = useAppStore();

  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 px-6 text-center space-y-4">
        <p className="font-display text-lg text-[var(--text-primary)]">
          Order not found
        </p>
        <p className="text-xs text-[var(--text-secondary)]">
          That propagation order could not be located in your local ledger.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-lime)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)]"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const info = getStageInfo(order.status);
  const nextStage = getNextPropagationStage(order.status);
  const lastEvent = order.events[order.events.length - 1];
  const thermal = THERMAL_OPTIONS[order.thermalProtection];

  return (
    <div className="space-y-8">
      {/* Breadcrumb & actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Pending Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
              {order.orderNumber}
            </h1>
            <StageBadge status={order.status} frostHold={order.frostHoldActive} />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Created {formatDateTime(order.createdAt)} · Est. dispatch{' '}
            {formatShortDate(order.estimatedShipDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)]"
          >
            <Printer className="h-3.5 w-3.5" />
            Care Sheet
          </button>
          <button
            type="button"
            onClick={() => {
              reorderToTray(order.id);
              router.push('/orders/new');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reorder
          </button>
          {settings.nurserySimulatorMode && nextStage && (
            <button
              type="button"
              onClick={() => advanceOrderStage(order.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]"
            >
              Advance to {STAGE_MAP[nextStage].shortLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 7-Stage Horizontal Milestone Track */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-secondary)]">
              Propagation Milestone Pipeline
            </p>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {info.label}
            </h2>
          </div>
          <span className="font-display text-2xl text-[var(--accent-lime)] tabular-nums">
            {info.progressPct}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {PROPAGATION_PIPELINE.map((step, idx) => {
            const done =
              order.status !== 'cancelled' && info.stepIndex >= idx;
            const current =
              order.status !== 'cancelled' && info.stepIndex === idx;
            return (
              <div
                key={step.key}
                className={`rounded-2xl border p-3 transition-colors ${
                  current
                    ? 'border-[var(--accent-lime)] bg-[var(--bg-surface-hover)]'
                    : done
                      ? 'border-[var(--border-strong)] bg-[var(--bg-canvas)]/60'
                      : 'border-[var(--border-subtle)] opacity-50'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[var(--text-muted)]">0{idx + 1}</span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      done ? 'bg-[var(--accent-lime)]' : 'bg-[var(--border-strong)]'
                    }`}
                  />
                </div>
                <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                  {step.shortLabel}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Specimens + Care Notes */}
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Products & Acclimation Protocol
            </h2>
            <div className="space-y-3">
              {order.items.map((item) => {
                const spec = specimens.find((s) => s.id === item.specimenId);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--card-photo-bg)]">
                        <Image
                          src={item.imageUrl}
                          alt={item.specimenName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {item.specimenName}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Qty {item.quantity} · {item.genus} · {item.nodeGrade} ·{' '}
                          {item.rootingMedium}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatCents(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                    {spec && (
                      <p className="text-xs text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-2.5 leading-relaxed">
                        <strong className="text-[var(--accent-lime)]">
                          Care Note:
                        </strong>{' '}
                        {spec.acclimationNotes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Lab Logs */}
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Chronological Chamber Logs
            </h2>
            <div className="space-y-4 border-l border-[var(--border-strong)] ml-2 pl-5">
              {[...order.events].reverse().map((ev, i) => (
                <div key={ev.id} className="relative">
                  <span
                    className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-surface)] ${
                      i === 0
                        ? 'bg-[var(--accent-lime)]'
                        : 'bg-[var(--text-muted)]'
                    }`}
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {ev.title}
                    </p>
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      {formatDateTime(ev.recordedAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {ev.notes}
                  </p>
                  <p className="mt-1 text-[11px] font-mono text-[var(--text-muted)]">
                    {ev.chamberTempF}°F · {ev.humidityPct}% RH ·{' '}
                    {ev.rootLengthMm}mm roots
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right telemetry & dispatch summary */}
        <aside className="lg:col-span-5 space-y-6">
          {lastEvent && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <Thermometer className="h-4 w-4 text-[var(--accent-lime)]" />
                <p className="mt-2 text-lg font-semibold tabular-nums">
                  {lastEvent.chamberTempF}°F
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">Temp</p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <Droplets className="h-4 w-4 text-[var(--accent-lime)]" />
                <p className="mt-2 text-lg font-semibold tabular-nums">
                  {lastEvent.humidityPct}%
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Humidity
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <Ruler className="h-4 w-4 text-[var(--accent-lime)]" />
                <p className="mt-2 text-lg font-semibold tabular-nums">
                  {lastEvent.rootLengthMm}mm
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Roots
                </p>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Thermal & Destination Summary
            </h2>
            <div className="space-y-2 text-xs text-[var(--text-secondary)]">
              <p className="flex items-center gap-1.5 text-[var(--text-primary)] font-medium">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                {order.shippingAddress.label}
              </p>
              <p>
                {order.shippingAddress.recipientName}
                <br />
                {order.shippingAddress.line1}
                {order.shippingAddress.line2
                  ? `, ${order.shippingAddress.line2}`
                  : ''}
                <br />
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">
                  Thermal Mode
                </span>
                <span className="text-[var(--text-primary)]">
                  {thermal.label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Subtotal</span>
                <span className="tabular-nums">
                  {formatCents(order.subtotalCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">
                  Shipping & Thermal
                </span>
                <span className="tabular-nums">
                  {formatCents(order.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)] text-sm font-semibold">
                <span>Total</span>
                <span className="text-[var(--accent-lime)] tabular-nums">
                  {formatCents(order.totalCents)}
                </span>
              </div>
            </div>

            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <button
                type="button"
                onClick={() => toggleOrderHold(order.id)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
              >
                <Snowflake className="h-3.5 w-3.5" />
                {order.frostHoldActive
                  ? 'Release Frost-Guard Hold'
                  : 'Pause with Frost-Guard Hold'}
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-xs text-[var(--text-secondary)]">
          Loading propagation telemetry...
        </div>
      }
    >
      <OrderDetailView params={params} />
    </Suspense>
  );
}
