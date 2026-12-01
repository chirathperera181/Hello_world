'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpDown,
  Filter,
  LayoutGrid,
  List,
  Plus,
  Sprout,
  Truck,
} from 'lucide-react';
import {
  formatCents,
  formatShortDate,
  getStageInfo,
  isPendingOrderStatus,
  PROPAGATION_PIPELINE,
} from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';
import {
  FacetedSidebar,
  type ActiveChip,
  type FacetGroup,
} from '@/components/ui/faceted-sidebar';
import { OrderCard } from '@/components/ui/order-card';
import { OrderDetailDrawer } from '@/components/ui/order-detail-drawer';
import { StageSegmentedBar } from '@/components/ui/stage-progress';

type StageTab =
  | 'all'
  | 'early'
  | 'rooting'
  | 'acclimating'
  | 'ready_to_ship'
  | 'shipped';

type SortKey = 'ship_soon' | 'progress_desc' | 'newest' | 'total_desc';

const STAGE_TABS: { key: StageTab; label: string }[] = [
  { key: 'all', label: 'All pending' },
  { key: 'early', label: 'Harvest & Callus' },
  { key: 'rooting', label: 'Rooting' },
  { key: 'acclimating', label: 'Acclimating' },
  { key: 'ready_to_ship', label: 'Ready to ship' },
  { key: 'shipped', label: 'In transit' },
];

export default function DashboardPage() {
  const { orders, settings, seedSampleOrders } = useAppStore();
  const [seedingSamples, setSeedingSamples] = useState(false);

  const [activeTab, setActiveTab] = useState<StageTab>('all');
  const [sortBy, setSortBy] = useState<SortKey>('ship_soon');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [selectedStages, setSelectedStages] = useState<string[]>([]);
  const [selectedGenera, setSelectedGenera] = useState<string[]>([]);

  const pendingOrders = useMemo(
    () => orders.filter((o) => isPendingOrderStatus(o.status)),
    [orders]
  );

  // KPI metrics
  const kpis = useMemo(() => {
    const rootingCount = pendingOrders.filter((o) =>
      ['harvested', 'callusing', 'rooting'].includes(o.status)
    ).length;
    const readyCount = pendingOrders.filter((o) =>
      ['ready_to_ship', 'shipped'].includes(o.status)
    ).length;
    const avgProgress =
      pendingOrders.length > 0
        ? Math.round(
            pendingOrders.reduce((sum, o) => sum + o.progressPct, 0) /
              pendingOrders.length
          )
        : 0;

    return {
      totalPending: pendingOrders.length,
      rootingCount,
      readyCount,
      avgProgress,
    };
  }, [pendingOrders]);

  const toggleFacet = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    val: string
  ) => {
    setter((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]
    );
  };

  const resetAllFilters = () => {
    setActiveTab('all');
    setSelectedStages([]);
    setSelectedGenera([]);
  };

  const tabCounts = useMemo(() => {
    return {
      all: pendingOrders.length,
      early: pendingOrders.filter((o) =>
        ['harvested', 'callusing'].includes(o.status)
      ).length,
      rooting: pendingOrders.filter((o) => o.status === 'rooting').length,
      acclimating: pendingOrders.filter((o) => o.status === 'acclimating')
        .length,
      ready_to_ship: pendingOrders.filter((o) => o.status === 'ready_to_ship')
        .length,
      shipped: pendingOrders.filter((o) => o.status === 'shipped').length,
    };
  }, [pendingOrders]);

  const filteredOrders = useMemo(() => {
    const matches = pendingOrders.filter((order) => {
      if (activeTab === 'early') {
        if (!['harvested', 'callusing'].includes(order.status)) return false;
      } else if (activeTab !== 'all' && order.status !== activeTab) {
        return false;
      }

      if (
        selectedStages.length > 0 &&
        !selectedStages.includes(order.status)
      ) {
        return false;
      }

      if (
        selectedGenera.length > 0 &&
        !order.items.some((i) => selectedGenera.includes(i.genus))
      ) {
        return false;
      }

      return true;
    });

    const sorted = [...matches];
    sorted.sort((a, b) => {
      if (sortBy === 'progress_desc') return b.progressPct - a.progressPct;
      if (sortBy === 'total_desc') return b.totalCents - a.totalCents;
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return (
        new Date(a.estimatedShipDate).getTime() -
        new Date(b.estimatedShipDate).getTime()
      );
    });
    return sorted;
  }, [pendingOrders, activeTab, selectedStages, selectedGenera, sortBy]);

  const facetGroups: FacetGroup[] = [
    {
      id: 'stage',
      title: 'Propagation Stage',
      options: PROPAGATION_PIPELINE.filter((s) => s.key !== 'delivered').map(
        (s) => ({
          value: s.key,
          label: s.label,
          count: pendingOrders.filter((o) => o.status === s.key).length,
        })
      ),
      selected: selectedStages,
      onToggle: (v) => toggleFacet(setSelectedStages, v),
    },
    {
      id: 'genus',
      title: 'Plant Species',
      searchable: true,
      searchPlaceholder: 'Search species',
      options: (['Monstera', 'Philodendron', 'Anthurium', 'Alocasia'] as const).map(
        (g) => ({
          value: g,
          label: g,
          count: pendingOrders.filter((o) => o.items.some((i) => i.genus === g))
            .length,
        })
      ),
      selected: selectedGenera,
      onToggle: (v) => toggleFacet(setSelectedGenera, v),
    },
  ];

  const activeChips: ActiveChip[] = [
    ...selectedStages.map((v) => ({
      id: `stage-${v}`,
      label: PROPAGATION_PIPELINE.find((s) => s.key === v)?.shortLabel ?? v,
      onRemove: () => toggleFacet(setSelectedStages, v),
    })),
    ...selectedGenera.map((v) => ({
      id: `genus-${v}`,
      label: v,
      onRemove: () => toggleFacet(setSelectedGenera, v),
    })),
  ];

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) ?? null;

  const isCompact = settings.densityMode === 'compact';

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Home <span className="mx-1.5 text-[var(--text-muted)]">·</span>{' '}
            Pending Orders
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Pending Orders
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((o) => !o)}
            className="lg:hidden inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
          >
            <Filter className="h-3.5 w-3.5" />
            Filters {activeChips.length > 0 ? `(${activeChips.length})` : ''}
          </button>

          <Link
            href="/orders/new"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors shadow-sm"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            New Order
          </Link>
        </div>
      </div>

      {/* Compact Apple-clean KPI strip */}
      <section aria-label="Propagation Pipeline Telemetry" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Pending Orders</span>
            <Sprout className="h-4 w-4 text-[var(--accent-lime)]" />
          </div>
          <p className="mt-2 font-display text-2xl text-[var(--text-primary)] tabular-nums">
            {kpis.totalPending}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Active across greenhouse benches
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>In Rooting Labs</span>
            <Activity className="h-4 w-4 text-[var(--accent-lime)]" />
          </div>
          <p className="mt-2 font-display text-2xl text-[var(--text-primary)] tabular-nums">
            {kpis.rootingCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Active in Water Culture vessels
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Ready / In Transit</span>
            <Truck className="h-4 w-4 text-[var(--status-emerald)]" />
          </div>
          <p className="mt-2 font-display text-2xl text-[var(--text-primary)] tabular-nums">
            {kpis.readyCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Queued for courier dispatch
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Avg. Root Progress</span>
            <span className="h-2 w-2 rounded-full bg-[var(--accent-lime)]" />
          </div>
          <p className="mt-2 font-display text-2xl text-[var(--accent-lime)] tabular-nums">
            {kpis.avgProgress}%
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Retail order pipeline
          </p>
        </div>
      </section>

      {/* Main 2-zone layout matching screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-8 items-start">
        <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block`}>
          <FacetedSidebar
            groups={facetGroups}
            activeChips={activeChips}
            onResetAll={resetAllFilters}
          />
        </div>

        <div className="space-y-6 min-w-0">
          {/* Underline tabs + sort + view toggle */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
              {STAGE_TABS.map((tab) => {
                const active = activeTab === tab.key;
                const count = tabCounts[tab.key];
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative shrink-0 pb-3 text-xs font-medium transition-colors ${
                      active
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="ml-1.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                      {count}
                    </span>
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--accent-lime)]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 pb-2.5">
              <div className="relative inline-flex items-center">
                <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <select
                  aria-label="Sort pending orders"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="appearance-none rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] pl-8 pr-7 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                >
                  <option value="ship_soon">Ship window</option>
                  <option value="progress_desc">Highest progress</option>
                  <option value="newest">Newest created</option>
                  <option value="total_desc">Order value</option>
                </select>
              </div>

              <div className="inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  aria-label="Gallery card view"
                  className={`rounded-full p-1.5 transition-colors ${
                    viewMode === 'cards'
                      ? 'bg-[var(--accent-lime)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Compact pipeline table view"
                  className={`rounded-full p-1.5 transition-colors ${
                    viewMode === 'table'
                      ? 'bg-[var(--accent-lime)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Orders display */}
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 px-6 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-lime)]/15 border border-[var(--accent-lime)]/30 text-[var(--accent-lime)]">
                <Sprout className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-semibold text-[var(--text-primary)]">
                  Your propagation bench is ready
                </p>
                <p className="mx-auto max-w-md text-xs text-[var(--text-secondary)]">
                  Place your first live botanical propagation order, or load 3 sample greenhouse orders to explore chamber telemetry immediately.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/orders/new"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  Create First Order
                </Link>
                <button
                  type="button"
                  disabled={seedingSamples}
                  onClick={async () => {
                    setSeedingSamples(true);
                    await seedSampleOrders();
                    setSeedingSamples(false);
                  }}
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] hover:border-[var(--accent-lime)] px-5 py-2.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-50 transition-colors"
                >
                  {seedingSamples
                    ? 'Loading Pipeline...'
                    : 'Load Sample Greenhouse Orders'}
                </button>
              </div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 px-6 text-center space-y-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No pending orders match your active filters
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Clear your stage or category filters, or create a fresh propagation order.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
                >
                  Reset Filters
                </button>
                <Link
                  href="/orders/new"
                  className="rounded-full bg-[var(--accent-lime)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  Create Order
                </Link>
              </div>
            </div>
          ) : viewMode === 'cards' ? (
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 ${
                isCompact ? 'gap-4' : 'gap-6'
              }`}
            >
              {filteredOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  compact={isCompact}
                  onSelect={(o) => setSelectedOrderId(o.id)}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="py-3.5 px-4 font-medium">Order</th>
                    <th className="py-3.5 px-4 font-medium">Products</th>
                    <th className="py-3.5 px-4 font-medium min-w-[180px]">
                      Stage & Progress
                    </th>
                    <th className="py-3.5 px-4 font-medium">Est. Ship</th>
                    <th className="py-3.5 px-4 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {filteredOrders.map((order) => {
                    const stageInfo = getStageInfo(order.status);
                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className="cursor-pointer hover:bg-[var(--bg-surface-hover)] transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {order.orderNumber}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[var(--text-primary)]">
                            {order.items[0]?.specimenName}
                            {order.items.length > 1
                              ? ` +${order.items.length - 1}`
                              : ''}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {order.items.reduce((a, b) => a + b.quantity, 0)}x · Water Culture
                          </p>
                        </td>
                        <td className="py-3.5 px-4 space-y-1.5">
                          <p className="text-xs font-medium text-[var(--text-primary)]">
                            {stageInfo.label}{' '}
                            <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                              · {order.progressPct}%
                            </span>
                          </p>
                          <StageSegmentedBar status={order.status} compact />
                        </td>
                        <td className="py-3.5 px-4 text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {formatShortDate(order.estimatedShipDate)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          {formatCents(order.totalCents)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <OrderDetailDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
      />
    </div>
  );
}
