'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  computeUnitPriceCents,
  formatCents,
  NODE_GRADE_MULTIPLIER,
  PLANT_SPECIES,
  STAND_CATEGORIES,
  THERMAL_OPTIONS,
} from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';
import type {
  Genus,
  NodeGrade,
  StandCategory,
  ThermalProtection,
} from '@/types/propagation';

interface DraftLine {
  specimenId: string;
  species: Genus;
  quantity: number;
  nodeGrade: NodeGrade;
  rootingMedium: 'Water Culture';
}

const DELIVERY_WINDOWS = [
  { key: 'Standard Thermal (2-Day)', feeCents: 0, note: 'Included' },
  { key: 'Overnight Priority', feeCents: 95000, note: '+LKR 950' },
  { key: 'Weekend Hold', feeCents: 0, note: 'Mon Dispatch' },
] as const;

export default function NewOrderPage() {
  const router = useRouter();
  const { specimens, tray, settings, createOrder } = useAppStore();

  const [lines, setLines] = useState<DraftLine[]>(() =>
    tray.length > 0
      ? tray.map((item) => ({
          specimenId: item.specimenId,
          species: item.species ?? 'Monstera',
          quantity: item.quantity,
          nodeGrade: item.nodeGrade,
          rootingMedium: item.rootingMedium,
        }))
      : [
          {
            specimenId: specimens[0]?.id ?? 'couple',
            species: 'Monstera',
            quantity: 1,
            nodeGrade: 'Rooted Cut',
            rootingMedium: 'Water Culture',
          },
        ]
  );

  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerStand, setPickerStand] = useState<'All' | StandCategory>('All');

  const [thermalProtection, setThermalProtection] = useState<ThermalProtection>(
    settings.autoThermalPack ? 'auto_weather_guard' : 'heat_pack_72h'
  );
  const [frostHoldEnabled, setFrostHoldEnabled] = useState<boolean>(
    settings.frostGuardEnabled
  );
  const [deliveryWindow, setDeliveryWindow] = useState<
    (typeof DELIVERY_WINDOWS)[number]['key']
  >('Standard Thermal (2-Day)');

  const defaultAddr =
    settings.savedAddresses.find((a) => a.isDefault) ??
    settings.savedAddresses[0];

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddr?.id ?? 'custom'
  );
  const [addressForm, setAddressForm] = useState({
    label: defaultAddr?.label ?? 'Studio Conservatory',
    recipientName: defaultAddr?.recipientName ?? '',
    line1: defaultAddr?.line1 ?? '',
    line2: defaultAddr?.line2 ?? '',
    city: defaultAddr?.city ?? '',
    state: defaultAddr?.state ?? '',
    postalCode: defaultAddr?.postalCode ?? '',
    country: defaultAddr?.country ?? 'United States',
  });
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectSavedAddress = (addrId: string) => {
    setSelectedAddressId(addrId);
    if (addrId === 'custom') {
      setAddressForm({
        label: 'Custom Destination',
        recipientName: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
      });
      return;
    }
    const found = settings.savedAddresses.find((a) => a.id === addrId);
    if (found) {
      setAddressForm({
        label: found.label,
        recipientName: found.recipientName,
        line1: found.line1,
        line2: found.line2 ?? '',
        city: found.city,
        state: found.state,
        postalCode: found.postalCode,
        country: found.country,
      });
    }
  };

  const visiblePickerSpecimens = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return specimens.filter((s) => {
      if (pickerStand !== 'All' && s.stand !== pickerStand) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.stand.toLowerCase().includes(q) &&
        !s.botanicalName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [pickerSearch, pickerStand, specimens]);

  const addOrIncrementLine = (specimenId: string) => {
    const spec = specimens.find((s) => s.id === specimenId);
    if (!spec) return;
    setLines((prev) => {
      const existingIdx = prev.findIndex((l) => l.specimenId === specimenId);
      if (existingIdx >= 0) {
        return prev.map((l, i) =>
          i === existingIdx ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          specimenId,
          species: 'Monstera',
          quantity: 1,
          nodeGrade: 'Rooted Cut',
          rootingMedium: 'Water Culture',
        },
      ];
    });
  };

  const updateLine = (idx: number, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, ...patch } : line))
    );
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const summary = useMemo(() => {
    const resolved = lines
      .map((line) => {
        const spec = specimens.find((s) => s.id === line.specimenId);
        if (!spec) return null;
        const unitCents = computeUnitPriceCents(
          spec.priceCents,
          line.nodeGrade
        );
        return {
          ...line,
          spec,
          unitCents,
          lineTotalCents: unitCents * line.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const subtotalCents = resolved.reduce(
      (sum, r) => sum + r.lineTotalCents,
      0
    );
    const thermalCents = THERMAL_OPTIONS[thermalProtection].feeCents;
    const windowCents =
      DELIVERY_WINDOWS.find((w) => w.key === deliveryWindow)?.feeCents ?? 0;
    const totalCents = subtotalCents + thermalCents + windowCents;
    const estDays =
      resolved.length > 0
        ? Math.max(...resolved.map((r) => Math.round(r.spec.estimatedRootDays * 0.7)))
        : 10;

    return {
      resolved,
      subtotalCents,
      shippingCents: thermalCents + windowCents,
      totalCents,
      estDays,
    };
  }, [deliveryWindow, lines, specimens, thermalProtection]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSubmitting(true);

    const result = await createOrder({
      items: lines,
      thermalProtection,
      frostHoldEnabled,
      deliveryWindow,
      shippingAddress: {
        ...addressForm,
        line2: addressForm.line2 || undefined,
      },
      notes: notes || undefined,
    });

    if (!result.ok) {
      setFormError(result.error);
      setSubmitting(false);
      return;
    }

    router.push(`/orders/${result.order.id}`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Pending Orders
          </Link>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            New Order
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Select your Water Culture stand & plant species, configure transit protection, and dispatch in three quick steps.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
          <strong className="text-[var(--text-primary)]">Retail · Water Culture</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 cols: Simple progressive form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Select Specimens */}
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-lime)]">
                  01 · Product Selection
                </span>
                <h2 className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                  Pick your products
                </h2>
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Filter products..."
                  className="w-full rounded-full bg-[var(--bg-pill)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none pl-9 pr-3.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            {/* Stand category filter pills */}
            <div className="flex flex-wrap gap-2">
              {(
                [{ key: 'All', label: 'All Stands' }, ...STAND_CATEGORIES] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPickerStand(tab.key)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium border transition-colors ${
                    pickerStand === tab.key
                      ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Compact specimen grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visiblePickerSpecimens.map((spec) => {
                const inOrder = lines.find((l) => l.specimenId === spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => addOrIncrementLine(spec.id)}
                    className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                      inOrder
                        ? 'border-[var(--accent-lime)]/65 bg-[var(--bg-surface-hover)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--card-photo-bg)]">
                      <Image
                        src={spec.imageUrl}
                        alt={spec.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {spec.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {formatCents(spec.priceCents)} · {spec.stockQty} left
                      </p>
                    </div>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        inOrder
                          ? 'bg-[var(--accent-lime)] text-[var(--accent-ink)]'
                          : 'border border-[var(--border-strong)] text-[var(--text-primary)]'
                      }`}
                    >
                      {inOrder ? inOrder.quantity : <Plus className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Configured order lines */}
            {lines.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Selected Line Items ({lines.length})
                </p>
                {lines.map((line, idx) => {
                  const spec = specimens.find((s) => s.id === line.specimenId);
                  if (!spec) return null;
                  return (
                    <div
                      key={`${line.specimenId}-${idx}`}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {spec.name}
                          </span>
                          <span className="text-xs text-[var(--accent-lime)] font-semibold tabular-nums">
                            {formatCents(
                              computeUnitPriceCents(
                                spec.priceCents,
                                line.nodeGrade
                              )
                            )}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] px-2.5 py-1">
                            <button
                              type="button"
                              onClick={() =>
                                line.quantity > 1
                                  ? updateLine(idx, {
                                      quantity: line.quantity - 1,
                                    })
                                  : removeLine(idx)
                              }
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="text-xs font-semibold tabular-nums min-w-4 text-center">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateLine(idx, { quantity: line.quantity + 1 })
                              }
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            aria-label="Remove item"
                            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--status-coral)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                            Plant Species
                          </label>
                          <select
                            value={line.species}
                            onChange={(e) =>
                              updateLine(idx, {
                                species: e.target.value as Genus,
                              })
                            }
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                          >
                            {PLANT_SPECIES.map((species) => (
                              <option key={species} value={species}>
                                {species}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                            Node Grade
                          </label>
                          <select
                            value={line.nodeGrade}
                            onChange={(e) =>
                              updateLine(idx, {
                                nodeGrade: e.target.value as NodeGrade,
                              })
                            }
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                          >
                            {(Object.keys(NODE_GRADE_MULTIPLIER) as NodeGrade[]).map(
                              (grade) => (
                                <option key={grade} value={grade}>
                                  {grade} ({NODE_GRADE_MULTIPLIER[grade].badge})
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                            Rooting Medium
                          </label>
                          <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]">
                            Water Culture
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Step 2: Climate & Delivery */}
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-lime)]">
                02 · Climate & Transit Protection
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                Safeguard live foliage in transit
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(THERMAL_OPTIONS) as ThermalProtection[]).map(
                (key) => {
                  const opt = THERMAL_OPTIONS[key];
                  const active = thermalProtection === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setThermalProtection(key)}
                      className={`rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-[var(--accent-lime)] bg-[var(--bg-surface-hover)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {opt.label}
                        </span>
                        <span className="text-xs font-mono text-[var(--accent-lime)]">
                          {opt.feeCents === 0
                            ? 'Free'
                            : formatCents(opt.feeCents)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {opt.description}
                      </p>
                    </button>
                  );
                }
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                  <Snowflake className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                  Enable Frost-Guard Hold ({settings.frostThresholdF}°F threshold)
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Automatically pauses dispatch if destination forecast dips below threshold.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={frostHoldEnabled}
                onClick={() => setFrostHoldEnabled((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  frostHoldEnabled
                    ? 'bg-[var(--accent-lime)]'
                    : 'bg-[var(--bg-pill)] border border-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    frostHoldEnabled
                      ? 'translate-x-6 bg-[var(--accent-ink)]'
                      : 'translate-x-1 bg-[var(--text-secondary)]'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Delivery Speed
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DELIVERY_WINDOWS.map((win) => {
                  const active = deliveryWindow === win.key;
                  return (
                    <button
                      key={win.key}
                      type="button"
                      onClick={() => setDeliveryWindow(win.key)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[var(--accent-lime)] bg-[var(--bg-surface-hover)]'
                          : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <p className="text-xs font-medium text-[var(--text-primary)]">
                        {win.key}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {win.note}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Step 3: Recipient & Destination */}
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-lime)]">
                03 · Destination
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                Delivery profile & greenhouse notes
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {settings.savedAddresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => selectSavedAddress(addr.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    selectedAddressId === addr.id
                      ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <MapPin className="h-3 w-3" />
                  {addr.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => selectSavedAddress('custom')}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedAddressId === 'custom'
                    ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--accent-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                + Custom Address
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  Recipient Name
                </label>
                <input
                  required
                  type="text"
                  value={addressForm.recipientName}
                  onChange={(e) =>
                    setAddressForm((p) => ({
                      ...p,
                      recipientName: e.target.value,
                    }))
                  }
                  placeholder="Elena Vance"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  Destination Label
                </label>
                <input
                  required
                  type="text"
                  value={addressForm.label}
                  onChange={(e) =>
                    setAddressForm((p) => ({ ...p, label: e.target.value }))
                  }
                  placeholder="Studio Conservatory"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  Street Address
                </label>
                <input
                  required
                  type="text"
                  value={addressForm.line1}
                  onChange={(e) =>
                    setAddressForm((p) => ({ ...p, line1: e.target.value }))
                  }
                  placeholder="420 Glasshouse Way, Suite 3B"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  City
                </label>
                <input
                  required
                  type="text"
                  value={addressForm.city}
                  onChange={(e) =>
                    setAddressForm((p) => ({ ...p, city: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    State
                  </label>
                  <input
                    required
                    type="text"
                    value={addressForm.state}
                    onChange={(e) =>
                      setAddressForm((p) => ({ ...p, state: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    Postal Code
                  </label>
                  <input
                    required
                    type="text"
                    value={addressForm.postalCode}
                    onChange={(e) =>
                      setAddressForm((p) => ({
                        ...p,
                        postalCode: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  Optional Lab & Packing Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="E.g., Hold if local humidity drops or wrap roots in damp moss collar..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-lime)]"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right 5 cols: Sticky Live Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Order Summary
            </h2>
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
              Est. ~{summary.estDays}d to ship
            </span>
          </div>

          <div className="space-y-3 border-y border-[var(--border-subtle)] py-4">
            {summary.resolved.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Select at least one product on the left.
              </p>
            ) : (
              summary.resolved.map((item, idx) => (
                <div
                  key={`${item.specimenId}-${idx}`}
                  className="flex items-start justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--text-primary)] truncate">
                      {item.quantity}x {item.spec.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {item.species} · {item.nodeGrade} · {item.rootingMedium}
                    </p>
                  </div>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                    {formatCents(item.lineTotalCents)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Products Subtotal</span>
              <span className="tabular-nums text-[var(--text-primary)]">
                {formatCents(summary.subtotalCents)}
              </span>
            </div>
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Thermal & Carrier</span>
              <span className="tabular-nums text-[var(--text-primary)]">
                {summary.shippingCents === 0
                  ? 'Free'
                  : formatCents(summary.shippingCents)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)] text-base font-semibold text-[var(--text-primary)]">
              <span>Total</span>
              <span className="tabular-nums text-[var(--accent-lime)]">
                {formatCents(summary.totalCents)}
              </span>
            </div>
          </div>

          {formError && (
            <div className="rounded-xl border border-[var(--status-coral)]/50 bg-[var(--status-coral)]/10 px-3.5 py-2.5 text-xs text-[var(--status-coral)]">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={summary.resolved.length === 0 || submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] disabled:opacity-40 px-6 py-3.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors shadow-lg"
          >
            <Check className="h-4 w-4 stroke-[2.5]" />
            {submitting ? 'Allocating Chamber...' : 'Place Propagation Order'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            7-day live arrival & acclimation guarantee included
          </p>
        </aside>
      </div>
    </form>
  );
}
