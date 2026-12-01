'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, Plus, RotateCcw, Search } from 'lucide-react';
import {
  formatCents,
  formatShortDate,
  isPendingOrderStatus,
} from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';
import { StageBadge, StageSegmentedBar } from '@/components/ui/stage-progress';

type LedgerFilter = 'all' | 'pending' | 'delivered' | 'cancelled';

export default function OrdersLedgerPage() {
  const router = useRouter();
  const { orders, reorderToTray } = useAppStore();
  const [filter, setFilter] = useState<LedgerFilter>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'pending' && !isPendingOrderStatus(o.status)) return false;
      if (filter === 'delivered' && o.status !== 'delivered') return false;
      if (filter === 'cancelled' && o.status !== 'cancelled') return false;
      if (q) {
        const hit =
          o.orderNumber.toLowerCase().includes(q) ||
          o.items.some((i) => i.specimenName.toLowerCase().includes(q)) ||
          o.shippingAddress.city.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [filter, orders, query]);

  const exportCsv = () => {
    const rows = [
      ['Order', 'Status', 'Progress%', 'Products', 'Destination', 'TotalLKR'],
      ...filtered.map((o) => [
        o.orderNumber,
        o.status,
        String(o.progressPct),
        o.items.map((i) => `${i.quantity}x ${i.specimenName}`).join('; '),
        `${o.shippingAddress.city}, ${o.shippingAddress.state}`,
        (o.totalCents / 100).toFixed(2),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rooted-studio-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Home <span className="mx-1.5 text-[var(--text-muted)]">·</span>{' '}
            Orders
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Order Ledger
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <Link
            href="/orders/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            New Order
          </Link>
        </div>
      </div>

      {/* Filter & search bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-6">
          {(
            [
              { key: 'all', label: 'All orders' },
              { key: 'pending', label: 'Pending' },
              { key: 'delivered', label: 'Delivered' },
              { key: 'cancelled', label: 'Cancelled' },
            ] as const
          ).map((t) => {
            const active = filter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                className={`relative pb-3 text-xs font-medium transition-colors ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--accent-lime)]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="pb-2.5 w-full sm:w-64">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order # or product..."
              className="w-full rounded-full bg-[var(--bg-pill)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none pl-9 pr-3.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              <th className="py-3.5 px-4 font-medium">Order</th>
              <th className="py-3.5 px-4 font-medium">Products</th>
              <th className="py-3.5 px-4 font-medium min-w-[170px]">Stage</th>
              <th className="py-3.5 px-4 font-medium">Destination</th>
              <th className="py-3.5 px-4 font-medium">Created</th>
              <th className="py-3.5 px-4 font-medium text-right">Total</th>
              <th className="py-3.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
            {filtered.map((order) => (
              <tr
                key={order.id}
                className="hover:bg-[var(--bg-surface-hover)] transition-colors"
              >
                <td className="py-4 px-4 font-mono font-semibold whitespace-nowrap">
                  <Link
                    href={`/orders/${order.id}`}
                    className="text-[var(--text-primary)] hover:text-[var(--accent-lime)]"
                  >
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="py-4 px-4">
                  <p className="font-medium text-[var(--text-primary)]">
                    {order.items[0]?.specimenName}
                    {order.items.length > 1 ? ` +${order.items.length - 1}` : ''}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {order.items.reduce((a, b) => a + b.quantity, 0)} unit(s)
                  </p>
                </td>
                <td className="py-4 px-4 space-y-1.5">
                  <StageBadge
                    status={order.status}
                    frostHold={order.frostHoldActive}
                  />
                  <StageSegmentedBar status={order.status} compact />
                </td>
                <td className="py-4 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                  {order.shippingAddress.city}, {order.shippingAddress.state}
                </td>
                <td className="py-4 px-4 text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                  {formatShortDate(order.createdAt)}
                </td>
                <td className="py-4 px-4 text-right font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                  {formatCents(order.totalCents)}
                </td>
                <td className="py-4 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <Link
                      href={`/orders/${order.id}`}
                      className="rounded-full border border-[var(--border-strong)] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)]"
                    >
                      Inspect
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        reorderToTray(order.id);
                        router.push('/orders/new');
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-pill)] border border-[var(--border-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reorder
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
