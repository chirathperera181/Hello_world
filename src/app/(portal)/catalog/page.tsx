'use client';

import { Suspense, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpDown,
  Droplets,
  Filter,
  Heart,
  Plus,
  Star,
  Thermometer,
  X,
} from 'lucide-react';
import {
  computeUnitPriceCents,
  formatCents,
  getStandLabel,
  PLANT_SPECIES,
  STAND_CATEGORIES,
} from '@/lib/propagation/stages';
import { useAppStore } from '@/lib/store/app-store';
import {
  FacetedSidebar,
  type ActiveChip,
  type FacetGroup,
} from '@/components/ui/faceted-sidebar';
import { SpecimenCard } from '@/components/ui/specimen-card';
import type {
  Genus,
  NodeGrade,
  Specimen,
  StandCategory,
} from '@/types/propagation';

type CatalogTab = 'all' | StandCategory;
type SortOption = 'top_rated' | 'price_asc' | 'price_desc' | 'fastest_root';

const CATALOG_TABS: { key: CatalogTab; label: string }[] = [
  { key: 'all', label: 'All Stands' },
  ...STAND_CATEGORIES,
];

const NODE_GRADES: NodeGrade[] = ['Single Node', 'Rooted Cut'];

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const { specimens, savedIds, toggleSaved, addToTray } = useAppStore();

  const [activeTab, setActiveTab] = useState<CatalogTab>('all');
  const [sortBy, setSortBy] = useState<SortOption>('top_rated');
  const [selectedPriceBands, setSelectedPriceBands] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [inspected, setInspected] = useState<Specimen | null>(null);
  const [inspectSpecies, setInspectSpecies] = useState<Genus>('Monstera');
  const [inspectGrade, setInspectGrade] = useState<NodeGrade>('Rooted Cut');

  const toggleFacet = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    val: string
  ) => {
    setter((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]
    );
  };

  const resetAll = () => {
    setActiveTab('all');
    setSelectedPriceBands([]);
    setSearchQuery('');
  };

  const standScopedSpecimens = useMemo(() => {
    if (activeTab === 'all') return specimens;
    return specimens.filter((s) => s.stand === activeTab);
  }, [activeTab, specimens]);

  const filteredSpecimens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = standScopedSpecimens.filter((s) => {
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.botanicalName.toLowerCase().includes(q) ||
          s.stageAvailable.toLowerCase().includes(q) ||
          s.stand.toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (selectedPriceBands.length > 0) {
        const inBand = selectedPriceBands.some((band) => {
          if (band === 'under_2000') return s.priceCents < 200000;
          if (band === '2000_2500')
            return s.priceCents >= 200000 && s.priceCents <= 250000;
          if (band === 'over_2500') return s.priceCents > 250000;
          return true;
        });
        if (!inBand) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'price_asc') return a.priceCents - b.priceCents;
      if (sortBy === 'price_desc') return b.priceCents - a.priceCents;
      if (sortBy === 'fastest_root')
        return a.estimatedRootDays - b.estimatedRootDays;
      return b.rating - a.rating;
    });
    return sorted;
  }, [standScopedSpecimens, searchQuery, selectedPriceBands, sortBy]);

  const facetGroups: FacetGroup[] = [
    {
      id: 'price',
      title: 'Price',
      options: [
        { value: 'under_2000', label: 'Under LKR 2,000' },
        { value: '2000_2500', label: 'LKR 2,000 – LKR 2,500' },
        { value: 'over_2500', label: 'LKR 2,500+' },
      ],
      selected: selectedPriceBands,
      onToggle: (v) => toggleFacet(setSelectedPriceBands, v),
    },
  ];

  const activeChips: ActiveChip[] = [
    ...(searchQuery
      ? [
          {
            id: 'q',
            label: `"${searchQuery}"`,
            onRemove: () => setSearchQuery(''),
          },
        ]
      : []),
    ...selectedPriceBands.map((v) => ({
      id: `p-${v}`,
      label:
        v === 'under_2000'
          ? 'Under LKR 2,000'
          : v === '2000_2500'
            ? 'LKR 2,000–2,500'
            : 'LKR 2,500+',
      onRemove: () => toggleFacet(setSelectedPriceBands, v),
    })),
  ];

  const openInspector = (specimen: Specimen) => {
    setInspected(specimen);
    setInspectSpecies('Monstera');
    setInspectGrade('Rooted Cut');
  };

  const handleQuickAdd = (specimen: Specimen) => {
    addToTray({
      specimenId: specimen.id,
      species: 'Monstera',
      quantity: 1,
      nodeGrade: 'Single Node',
      rootingMedium: 'Water Culture',
    });
  };

  return (
    <div className="space-y-8">
      {/* Header matching Protech reference */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Home <span className="mx-1.5 text-[var(--text-muted)]">·</span>{' '}
            Products
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Products
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen((o) => !o)}
          className="lg:hidden inline-flex items-center gap-2 self-start rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          <Filter className="h-3.5 w-3.5" />
          Filters {activeChips.length > 0 ? `(${activeChips.length})` : ''}
        </button>
      </div>

      {/* 2-column marketplace layout matching screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-8 items-start">
        <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block`}>
          <FacetedSidebar
            groups={facetGroups}
            activeChips={activeChips}
            onResetAll={resetAll}
          />
        </div>

        <div className="space-y-6 min-w-0">
          {/* Horizontal underline tabs + Sort pill */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
              {CATALOG_TABS.map((tab) => {
                const active = activeTab === tab.key;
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
                    {tab.label}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--accent-lime)]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="relative inline-flex items-center self-end sm:self-auto shrink-0 pb-2.5">
              <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="appearance-none rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] pl-8 pr-7 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-lime)]"
              >
                <option value="top_rated">Top rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="fastest_root">Fastest rooting</option>
              </select>
            </div>
          </div>

          {filteredSpecimens.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 px-6 text-center space-y-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No products match those filters
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredSpecimens.map((specimen) => (
                <SpecimenCard
                  key={specimen.id}
                  specimen={specimen}
                  saved={savedIds.includes(specimen.id)}
                  onToggleSaved={toggleSaved}
                  onAddToTray={handleQuickAdd}
                  onInspect={openInspector}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Specimen quick-inspect modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setInspected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={inspected.name}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2"
          >
            <div className="relative aspect-square bg-[var(--card-photo-bg)]">
              <Image
                src={inspected.imageUrl}
                alt={inspected.name}
                fill
                sizes="(max-width: 768px) 100vw, 350px"
                className="object-cover"
              />
              {inspected.badgeText && (
                <span className="absolute top-4 left-4 rounded-full bg-[var(--accent-lime)] px-3 py-1 text-xs font-semibold text-[var(--accent-ink)]">
                  {inspected.badgeText}
                </span>
              )}
            </div>

            <div className="p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                      {getStandLabel(inspected.stand)} · {inspected.sku}
                    </p>
                    <h2 className="mt-1 text-xl font-semibold text-[var(--text-primary)]">
                      {inspected.name}
                    </h2>
                    <p className="text-xs italic text-[var(--text-muted)]">
                      {inspected.botanicalName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspected(null)}
                    aria-label="Close modal"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1 text-[var(--text-primary)] font-medium">
                    <Star className="h-3.5 w-3.5 fill-[var(--accent-lime)] text-[var(--accent-lime)]" />
                    {inspected.rating.toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Thermometer className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                    {inspected.tempRangeF}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                    {inspected.humidityTargetPct}% RH
                  </span>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {inspected.acclimationNotes}
                </p>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Plant Species
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {PLANT_SPECIES.map((species) => (
                      <button
                        key={species}
                        type="button"
                        onClick={() => setInspectSpecies(species)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                          inspectSpecies === species
                            ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--accent-ink)]'
                            : 'border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {species}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Node Grade
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {NODE_GRADES.map((grade) => (
                      <button
                        key={grade}
                        type="button"
                        onClick={() => setInspectGrade(grade)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                          inspectGrade === grade
                            ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--accent-ink)]'
                            : 'border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {grade}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Rooting Medium
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill)] border border-[var(--accent-lime)] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)]">
                      Water Culture
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[var(--text-secondary)]">
                    Configured Unit Price
                  </span>
                  <span className="text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatCents(
                      computeUnitPriceCents(inspected.priceCents, inspectGrade)
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSaved(inspected.id)}
                    aria-label="Toggle saved product"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      savedIds.includes(inspected.id)
                        ? 'bg-[var(--text-primary)] border-[var(--text-primary)] text-[#0E0F12]'
                        : 'border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-lime)]'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        savedIds.includes(inspected.id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      addToTray({
                        specimenId: inspected.id,
                        species: inspectSpecies,
                        quantity: 1,
                        nodeGrade: inspectGrade,
                        rootingMedium: 'Water Culture',
                      });
                      setInspected(null);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add to Tray
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      addToTray({
                        specimenId: inspected.id,
                        species: inspectSpecies,
                        quantity: 1,
                        nodeGrade: inspectGrade,
                        rootingMedium: 'Water Culture',
                      });
                      setInspected(null);
                      router.push('/orders/new');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
                  >
                    Order
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-xs text-[var(--text-secondary)]">
          Loading botanical catalog...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
