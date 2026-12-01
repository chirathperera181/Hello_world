'use client';

import Image from 'next/image';
import { Heart, Plus, Star } from 'lucide-react';
import { formatCents } from '@/lib/propagation/stages';
import type { Specimen } from '@/types/propagation';

interface SpecimenCardProps {
  specimen: Specimen;
  saved: boolean;
  onToggleSaved: (id: string) => void;
  onAddToTray: (specimen: Specimen) => void;
  onInspect: (specimen: Specimen) => void;
}

export function SpecimenCard({
  specimen,
  saved,
  onToggleSaved,
  onAddToTray,
  onInspect,
}: SpecimenCardProps) {
  return (
    <article className="group flex flex-col">
      {/* 1:1 Dark studio gallery container matching Protech reference */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[var(--card-photo-bg)] border border-[var(--border-subtle)] group-hover:border-[var(--border-strong)] transition-colors">
        <button
          type="button"
          onClick={() => onInspect(specimen)}
          className="relative block h-full w-full focus:outline-none"
          aria-label={`Inspect ${specimen.name}`}
        >
          <Image
            src={specimen.imageUrl}
            alt={specimen.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        {/* Top-left acid-lime badge */}
        {specimen.badgeText && (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[var(--accent-lime)] px-2.5 py-1 text-[11px] font-semibold tracking-tight text-[var(--accent-ink)]">
            {specimen.badgeText}
          </span>
        )}

        {/* Top-right circular favorite toggle */}
        <button
          type="button"
          onClick={() => onToggleSaved(specimen.id)}
          aria-label={saved ? 'Remove from saved products' : 'Save product'}
          className={`absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
            saved
              ? 'bg-[var(--text-primary)] border-[var(--text-primary)] text-[#0E0F12]'
              : 'bg-black/35 border-white/20 text-white hover:border-white/45'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Subtle bottom quick-add pill on hover / mobile */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between opacity-100 sm:opacity-0 sm:translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[11px] text-white/85">
            {specimen.stockQty} available · Water Culture
          </span>
          <button
            type="button"
            onClick={() => onAddToTray(specimen)}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-ink)] shadow-lg transition-colors"
          >
            <Plus className="h-3 w-3 stroke-[2.5]" />
            Add
          </button>
        </div>
      </div>

      {/* Clean 3-row metadata footer matching reference screenshot */}
      <div className="mt-3 space-y-1 px-0.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] truncate">
            {specimen.stageAvailable} · Water Culture
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)] tabular-nums">
            <Star className="h-3 w-3 fill-[var(--accent-lime)] text-[var(--accent-lime)]" />
            {specimen.rating.toFixed(1)}
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
            {formatCents(specimen.priceCents)}
          </span>
          {specimen.compareAtCents && (
            <span className="text-xs text-[var(--text-muted)] line-through tabular-nums">
              {formatCents(specimen.compareAtCents)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onInspect(specimen)}
          className="block text-left text-sm font-medium text-[var(--text-primary)]/90 hover:text-[var(--accent-lime)] transition-colors truncate w-full"
        >
          {specimen.name}
        </button>
      </div>
    </article>
  );
}
