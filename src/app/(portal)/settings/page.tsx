'use client';

import { useState } from 'react';
import {
  Bell,
  Check,
  LogOut,
  MapPin,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '@/lib/store/app-store';
import type {
  DensityMode,
  RootingThreshold,
  ThemeMode,
} from '@/types/propagation';

const THEME_PRESETS: {
  key: ThemeMode;
  name: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    key: 'obsidian',
    name: 'Obsidian Studio',
    desc: 'Default deep matte charcoal with electric lime.',
    swatches: ['#0e0f12', '#17181e', '#ddf247'],
  },
  {
    key: 'high_contrast',
    name: 'Midnight Contrast',
    desc: 'Ultra-crisp borders for low-light greenhouses.',
    swatches: ['#060708', '#111216', '#e7ff47'],
  },
  {
    key: 'botanical_slate',
    name: 'Botanical Slate',
    desc: 'Subtle deep moss undertone across panels.',
    swatches: ['#0d1210', '#151c19', '#d4f448'],
  },
  {
    key: 'daylight',
    name: 'Daylight Conservatory',
    desc: 'Bright glare-resistant surface for sunny benches.',
    swatches: ['#f3f4f0', '#ffffff', '#c8e629'],
  },
];

export default function SettingsPage() {
  const {
    user,
    settings,
    updateSettings,
    addAddress,
    removeAddress,
    setDefaultAddress,
    resetDemoData,
  } = useAppStore();

  const [newAddressOpen, setNewAddressOpen] = useState(false);
  const [addrDraft, setAddrDraft] = useState({
    label: '',
    recipientName: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
    isDefault: false,
  });

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrDraft.label || !addrDraft.line1 || !addrDraft.recipientName) return;
    addAddress(addrDraft);
    setAddrDraft({
      label: '',
      recipientName: '',
      line1: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'United States',
      isDefault: false,
    });
    setNewAddressOpen(false);
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Home <span className="mx-1.5 text-[var(--text-muted)]">·</span>{' '}
            Settings
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Workspace Settings
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Tune visual surface theme, density, and delivery preferences for your retail portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
            {user.email}
          </span>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Preferences
          </button>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-coral)]/40 px-4 py-2 text-xs font-medium text-[var(--status-coral)] hover:bg-[var(--status-coral)]/10 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </div>

      {/* Surface Theme & Density */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--accent-lime)]" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Surface Theme & Layout Density
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {THEME_PRESETS.map((theme) => {
            const active = settings.themeMode === theme.key;
            return (
              <button
                key={theme.key}
                type="button"
                onClick={() => updateSettings({ themeMode: theme.key })}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-[var(--accent-lime)] bg-[var(--bg-surface-hover)]'
                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    {theme.swatches.map((hex) => (
                      <span
                        key={hex}
                        style={{ backgroundColor: hex }}
                        className="h-4 w-4 rounded-full border border-white/20"
                      />
                    ))}
                  </div>
                  {active && (
                    <Check className="h-4 w-4 text-[var(--accent-lime)]" />
                  )}
                </div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {theme.name}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)] leading-snug">
                  {theme.desc}
                </p>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--text-primary)]">
              Interface Density
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Switch between spacious Apple-style cards or compact greenhouse telemetry spacing.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] p-1 self-start">
            {(['airy', 'compact'] as DensityMode[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => updateSettings({ densityMode: d })}
                className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition-colors ${
                  settings.densityMode === d
                    ? 'bg-[var(--accent-lime)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Climate & Propagation Guardrails */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Snowflake className="h-4 w-4 text-[var(--accent-lime)]" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Climate Guardrails & Lab Rules
          </h2>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Frost-Guard Auto-Hold
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Pause dispatch automatically when route temperature falls below threshold.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-pill)] px-3 py-1 text-xs">
                <input
                  aria-label="Frost threshold temperature in Fahrenheit"
                  type="number"
                  min={25}
                  max={55}
                  value={settings.frostThresholdF}
                  onChange={(e) =>
                    updateSettings({
                      frostThresholdF: Number(e.target.value) || 38,
                    })
                  }
                  className="w-10 bg-transparent text-center font-mono text-[var(--text-primary)] focus:outline-none"
                />
                <span className="text-[var(--text-muted)]">°F</span>
              </div>
              <ToggleButton
                checked={settings.frostGuardEnabled}
                onToggle={() =>
                  updateSettings({
                    frostGuardEnabled: !settings.frostGuardEnabled,
                  })
                }
                label="Toggle Frost Guard"
              />
            </div>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Auto Weather-Guard Thermal Packing
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Pre-select dynamic 72h heat or chilled gel packs on every new order.
              </p>
            </div>
            <ToggleButton
              checked={settings.autoThermalPack}
              onToggle={() =>
                updateSettings({ autoThermalPack: !settings.autoThermalPack })
              }
              label="Toggle Auto Thermal Pack"
            />
          </div>

          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Minimum Rooting Readiness Threshold
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Earliest biological milestone cleared for dispatch on standard orders.
              </p>
            </div>
            <div className="inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] p-1 self-start">
              {(
                [
                  { key: 'callusing', label: 'Callused' },
                  { key: 'rooting', label: 'Rooted' },
                  { key: 'acclimated', label: 'Acclimated' },
                ] as { key: RootingThreshold; label: string }[]
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() =>
                    updateSettings({ minRootingThreshold: t.key })
                  }
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    settings.minRootingThreshold === t.key
                      ? 'bg-[var(--accent-lime)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                Nursery Stage Simulator (Interactive Preview)
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Show stage-advance button inside Order Inspector to preview live rooting milestones.
              </p>
            </div>
            <ToggleButton
              checked={settings.nurserySimulatorMode}
              onToggle={() =>
                updateSettings({
                  nurserySimulatorMode: !settings.nurserySimulatorMode,
                })
              }
              label="Toggle Simulator Mode"
            />
          </div>
        </div>
      </section>

      {/* 4. Notifications & Saved Addresses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--accent-lime)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Notification Channels
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Rooting Stage Transitions
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Alert when cuttings enter rooting, acclimation, or dispatch.
                </p>
              </div>
              <ToggleButton
                checked={settings.notifyStageChanges}
                onToggle={() =>
                  updateSettings({
                    notifyStageChanges: !settings.notifyStageChanges,
                  })
                }
                label="Toggle Stage Alerts"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Rare Cultivar Drop Alerts
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Priority notice when saved watchlist cultivars replenish.
                </p>
              </div>
              <ToggleButton
                checked={settings.notifyRestocks}
                onToggle={() =>
                  updateSettings({ notifyRestocks: !settings.notifyRestocks })
                }
                label="Toggle Restock Alerts"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--accent-lime)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Saved Destinations
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setNewAddressOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)]"
            >
              <Plus className="h-3 w-3" />
              Add
            </button>
          </div>

          {newAddressOpen && (
            <form
              onSubmit={handleSaveAddress}
              className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]/70 p-4 space-y-2.5"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Label (e.g. Lab)"
                  value={addrDraft.label}
                  onChange={(e) =>
                    setAddrDraft((p) => ({ ...p, label: e.target.value }))
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <input
                  required
                  placeholder="Recipient"
                  value={addrDraft.recipientName}
                  onChange={(e) =>
                    setAddrDraft((p) => ({
                      ...p,
                      recipientName: e.target.value,
                    }))
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <input
                required
                placeholder="Street Address"
                value={addrDraft.line1}
                onChange={(e) =>
                  setAddrDraft((p) => ({ ...p, line1: e.target.value }))
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  placeholder="City"
                  value={addrDraft.city}
                  onChange={(e) =>
                    setAddrDraft((p) => ({ ...p, city: e.target.value }))
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <input
                  required
                  placeholder="State"
                  value={addrDraft.state}
                  onChange={(e) =>
                    setAddrDraft((p) => ({ ...p, state: e.target.value }))
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <input
                  required
                  placeholder="Postal"
                  value={addrDraft.postalCode}
                  onChange={(e) =>
                    setAddrDraft((p) => ({ ...p, postalCode: e.target.value }))
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[var(--accent-lime)] py-2 text-xs font-semibold text-[var(--accent-ink)]"
              >
                Save Destination
              </button>
            </form>
          )}

          <div className="space-y-2.5">
            {settings.savedAddresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {addr.label}
                    </p>
                    {addr.isDefault && (
                      <span className="rounded-full bg-[var(--accent-lime)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-ink)]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    {addr.recipientName} · {addr.line1}, {addr.city},{' '}
                    {addr.state}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => setDefaultAddress(addr.id)}
                      className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-lime)]"
                    >
                      Set default
                    </button>
                  )}
                  {settings.savedAddresses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAddress(addr.id)}
                      aria-label={`Remove ${addr.label}`}
                      className="text-[var(--text-muted)] hover:text-[var(--status-coral)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function ToggleButton({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked
          ? 'bg-[var(--accent-lime)]'
          : 'bg-[var(--bg-pill)] border border-[var(--border-strong)]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
          checked
            ? 'translate-x-6 bg-[var(--accent-ink)]'
            : 'translate-x-1 bg-[var(--text-secondary)]'
        }`}
      />
    </button>
  );
}
