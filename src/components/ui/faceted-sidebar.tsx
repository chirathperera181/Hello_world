'use client';

import { useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface FacetOption {
  value: string;
  label: string;
  count?: number;
}

export interface FacetGroup {
  id: string;
  title: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  options: FacetOption[];
  selected: string[];
  onToggle: (value: string) => void;
}

export interface ActiveChip {
  id: string;
  label: string;
  onRemove: () => void;
}

interface FacetedSidebarProps {
  groups: FacetGroup[];
  activeChips: ActiveChip[];
  onResetAll: () => void;
}

export function FacetedSidebar({
  groups,
  activeChips,
  onResetAll,
}: FacetedSidebarProps) {
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(groups.map((g) => [g.id, true]))
  );
  const [searchMap, setSearchMap] = useState<Record<string, string>>({});

  const toggleGroup = (id: string) => {
    setOpenMap((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  return (
    <aside className="w-full space-y-5">
      {/* Reset & active filter pills matching reference screenshot */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={onResetAll}
          disabled={activeChips.length === 0}
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-default transition-colors"
        >
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--bg-surface-hover)] text-[var(--text-secondary)]">
            <X className="h-2.5 w-2.5" />
          </span>
          Reset filters
        </button>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-pill)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-[var(--text-secondary)]" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible facet accordions */}
      <div className="space-y-4">
        {groups.map((group) => {
          const isOpen = openMap[group.id] ?? true;
          const query = (searchMap[group.id] ?? '').trim().toLowerCase();
          const visibleOptions = query
            ? group.options.filter((o) =>
                o.label.toLowerCase().includes(query)
              )
            : group.options;

          return (
            <div
              key={group.id}
              className="border-t border-[var(--border-subtle)] pt-4"
            >
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="flex w-full items-center justify-between text-left group"
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {group.title}
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {isOpen && (
                <div className="mt-3.5 space-y-2.5">
                  {group.searchable && (
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
                      <input
                        type="search"
                        value={searchMap[group.id] ?? ''}
                        onChange={(e) =>
                          setSearchMap((prev) => ({
                            ...prev,
                            [group.id]: e.target.value,
                          }))
                        }
                        placeholder={group.searchPlaceholder ?? `Search ${group.title.toLowerCase()}`}
                        className="w-full rounded-full bg-[var(--bg-pill)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none pl-9 pr-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    {visibleOptions.map((opt) => {
                      const checked = group.selected.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => group.onToggle(opt.value)}
                          className="flex w-full items-center justify-between gap-2.5 text-left py-0.5 group"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
                                checked
                                  ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--accent-ink)]'
                                  : 'border-[var(--border-strong)] bg-transparent group-hover:border-[var(--text-secondary)]'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={`text-xs truncate transition-colors ${
                                checked
                                  ? 'text-[var(--text-primary)] font-medium'
                                  : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {opt.label}
                            </span>
                          </span>
                          {typeof opt.count === 'number' && (
                            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                              {opt.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
