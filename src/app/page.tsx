import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { createClient as createAnonClient } from '@supabase/supabase-js';
import {
  Activity,
  ArrowRight,
  Check,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Star,
} from 'lucide-react';
import { HeroTelemetryPreview } from '@/components/landing/hero-telemetry-preview';
import { SEED_SPECIMENS } from '@/lib/data/seed';
import { formatCents } from '@/lib/propagation/stages';
import { mapSpecimenRow } from '@/lib/supabase/mappers';
import type { Database } from '@/types/database';
import type { Specimen } from '@/types/propagation';

async function fetchFeaturedSpecimens(): Promise<Specimen[]> {
  try {
    const supabase = createAnonClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );
    const { data, error } = await supabase
      .from('specimens')
      .select('*')
      .eq('is_active', true)
      .order('is_bestseller', { ascending: false })
      .order('name', { ascending: true });

    if (error || !data || data.length === 0) return SEED_SPECIMENS;
    return data.map(mapSpecimenRow);
  } catch {
    return SEED_SPECIMENS;
  }
}

async function SpecimenShowcaseGrid() {
  const specimens = await fetchFeaturedSpecimens();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {specimens.map((specimen) => (
        <article
          key={specimen.id}
          className="group flex flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 hover:border-[var(--border-strong)] transition-colors"
        >
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#17181E]">
            <Image
              src={specimen.imageUrl}
              alt={specimen.name}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            {specimen.badgeText && (
              <span className="absolute top-3 left-3 rounded-full bg-[var(--accent-lime)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-ink)]">
                {specimen.badgeText}
              </span>
            )}
            <span className="absolute bottom-3 left-3 rounded-full bg-black/70 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[11px] text-white/85">
              {specimen.stockQty} available · {specimen.rootingMedium}
            </span>
          </div>

          <div className="mt-3.5 px-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] truncate">
                {specimen.stageAvailable} · Water Culture
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)] tabular-nums">
                <Star className="h-3 w-3 fill-[var(--accent-lime)] text-[var(--accent-lime)]" />
                {specimen.rating.toFixed(1)}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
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
              <Link
                href="/orders/new"
                prefetch={false}
                className="text-xs font-semibold text-[var(--accent-lime)] hover:underline"
              >
                Reserve →
              </Link>
            </div>

            <p className="text-sm font-medium text-[var(--text-primary)] truncate">
              {specimen.name}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top public header */}
      <header className="sticky top-0 z-40 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Image
              src="/logo-mark.png"
              alt="Rooted Studio logo"
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg object-cover border border-[var(--border-subtle)]"
            />
            <span className="font-display text-sm tracking-wide">
              ROOTED STUDIO
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[var(--text-secondary)]">
            <a href="#telemetry" className="hover:text-[var(--text-primary)] transition-colors">
              Telemetry
            </a>
            <a href="#products" className="hover:text-[var(--text-primary)] transition-colors">
              Live Drops
            </a>
            <a href="#plans" className="hover:text-[var(--text-primary)] transition-colors">
              Retail Studio
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full border border-[var(--border-strong)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
            >
              Client Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-lime)]" />
                Live Propagation Lab · Batch #048 Open
              </div>

              <h1 className="font-display text-3xl sm:text-5xl leading-[1.12] tracking-tight text-[var(--text-primary)]">
                Rare Nodes.
                <br />
                Tracked to the
                <br />
                <span className="text-[var(--accent-lime)]">Millimeter.</span>
              </h1>

              <p className="max-w-lg text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                Rooted Studio is a precision botanical propagation platform for collectors and nurseries. Order verified variegated cuttings and tissue cultures, monitor chamber humidity and root mass in real time, and ship only inside safe thermal windows.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] px-6 py-3 text-xs sm:text-sm font-semibold text-[var(--accent-ink)] transition-colors shadow-lg"
                >
                  Open Free Client Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#products"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] hover:border-[var(--text-secondary)] px-6 py-3 text-xs sm:text-sm font-medium text-[var(--text-primary)] transition-colors"
                >
                  Explore Live Drops
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[var(--border-subtle)] max-w-lg">
                <div>
                  <p className="font-display text-xl text-[var(--text-primary)] tabular-nums">
                    98.4%
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Live arrival rate
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl text-[var(--accent-lime)] tabular-nums">
                    6-Stage
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Chamber telemetry
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl text-[var(--text-primary)] tabular-nums">
                    72hr
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Thermal guardrails
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroTelemetryPreview />
            </div>
          </div>
        </section>

        {/* Bento Feature Strip */}
        <section
          id="telemetry"
          className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 py-20"
        >
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-lime)]">
                Built for Living Inventory
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
                Zero guesswork between cutting and delivery.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]">
                  <Activity className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  Live Rooting Telemetry
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Watch every pending order advance from mother-node excision through callusing, root elongation (mm), and humidity dome acclimation.
                </p>
              </div>

              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]">
                  <Snowflake className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  Frost-Guard Auto-Hold
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Set your destination temperature threshold once. We automatically hold dispatch and bundle 72h thermal liners whenever cold fronts hit.
                </p>
              </div>

              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  Retail Studio Workflow
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Browse by propagation stand and plant species, order in clean Water Culture vessels, and reorder past setups in one click.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Supabase Products Grid */}
        <section
          id="products"
          className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-20 space-y-10"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-lime)]">
                Live Lab Catalog
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
                Available Products
              </h2>
            </div>
            <Link
              href="/catalog"
              prefetch={false}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-lime)] hover:underline"
            >
              Filter Full Catalog in Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <Suspense
            fallback={
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse"
                  />
                ))}
              </div>
            }
          >
            <SpecimenShowcaseGrid />
          </Suspense>
        </section>

        {/* Retail Studio Section */}
        <section
          id="plans"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 py-20"
        >
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-xl mx-auto">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-lime)]">
                Retail Workspace
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
                Tailored for modern plant collectors.
              </h2>
            </div>

            <div className="max-w-xl mx-auto">
              <div className="rounded-3xl border border-[var(--accent-lime)]/60 bg-[var(--bg-surface)] p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="inline-block rounded-full bg-[var(--accent-lime)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-ink)]">
                    Retail Mode
                  </span>
                  <h3 className="font-display text-xl text-[var(--text-primary)]">
                    Private Conservatory & Home Studios
                  </h3>
                  <ul className="space-y-2.5 text-xs text-[var(--text-secondary)]">
                    {[
                      'Stand-first ordering across Water Culture vessels',
                      'Single-unit & rooted product ordering in LKR',
                      'Live propagation progress & root-length timeline',
                      '1-click reorders and CSV order exports',
                    ].map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] py-3 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
                >
                  Open Client Portal
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1360px] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <Image
              src="/logo-mark.png"
              alt="Rooted Studio logo"
              width={24}
              height={24}
              className="h-6 w-6 rounded-md object-cover border border-[var(--border-subtle)]"
            />
            <span className="font-display text-xs text-[var(--text-primary)]">
              ROOTED STUDIO
            </span>
            <span>· Botanical Propagation Studio</span>
          </div>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            Powered by Next.js, Supabase RLS & Thermal-Guarded Logistics
          </p>
        </div>
      </footer>
    </div>
  );
}
