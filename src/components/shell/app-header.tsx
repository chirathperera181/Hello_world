'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Heart,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store/app-store';

const PRIMARY_NAV = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/catalog', label: 'Catalog' },
  { href: '/orders/new', label: 'New Order' },
  { href: '/orders', label: 'Orders' },
  { href: '/settings', label: 'Settings' },
];

interface AppHeaderProps {
  onOpenSearch: () => void;
  onOpenTray: () => void;
}

function PrimaryNavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
      {PRIMARY_NAV.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== '/orders' && pathname.startsWith(item.href + '/'));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`text-xs font-medium transition-colors ${
              active
                ? 'text-[var(--accent-lime)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SavedNavLink({ count }: { count: number }) {
  const pathname = usePathname();
  return (
    <Link
      href="/saved"
      aria-label="Saved products"
      className="relative inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
    >
      <Heart
        className={`h-4 w-4 ${
          pathname === '/saved' ? 'text-[var(--accent-lime)] fill-current' : ''
        }`}
      />
      <span className="hidden sm:inline">Saved</span>
      {count > 0 && (
        <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}

export function AppHeader({ onOpenSearch, onOpenTray }: AppHeaderProps) {
  const { user, tray, savedIds, settings } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const trayCount = tray.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand wordmark + Catalog/Menu pill */}
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 text-[var(--text-primary)] hover:opacity-90 transition-opacity"
          >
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

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-pill)] hover:border-[var(--text-secondary)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors"
            >
              {menuOpen ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Menu className="h-3.5 w-3.5" />
              )}
              <span>Menu</span>
            </button>

            {menuOpen && (
              <div className="absolute left-0 mt-2.5 w-64 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-2xl z-50">
                <div className="px-3 py-2 border-b border-[var(--border-subtle)] mb-1">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {user.email}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--accent-lime)] capitalize mt-1">
                    Retail Studio · {settings.themeMode.replace('_', ' ')}
                  </p>
                </div>
                {[
                  { href: '/dashboard', label: 'Pending Orders & Progress' },
                  { href: '/orders/new', label: 'Create New Order' },
                  { href: '/catalog', label: 'Product Catalog' },
                  { href: '/orders', label: 'Order Ledger & History' },
                  { href: '/saved', label: `Saved Watchlist (${savedIds.length})` },
                  { href: '/settings', label: 'Workspace Settings' },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
                <form action="/auth/signout" method="post" className="mt-1 pt-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--status-coral)] hover:bg-[var(--status-coral)]/10 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Center sparse horizontal navigation isolated in Suspense */}
        <Suspense
          fallback={
            <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
              {PRIMARY_NAV.map((item) => (
                <span
                  key={item.href}
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  {item.label}
                </span>
              ))}
            </nav>
          }
        >
          <PrimaryNavLinks />
        </Suspense>

        {/* Right utility cluster */}
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search products and orders"
            className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Search className="h-4 w-4" />
            <span className="hidden lg:inline rounded border border-[var(--border-subtle)] bg-[var(--bg-pill)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              ⌘K
            </span>
          </button>

          <Suspense
            fallback={
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Heart className="h-4 w-4" />
                <span className="hidden sm:inline">Saved</span>
              </span>
            }
          >
            <SavedNavLink count={savedIds.length} />
          </Suspense>

          <button
            type="button"
            onClick={onOpenTray}
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-lime)] transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Tray</span>
            {trayCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent-lime)] px-1.5 text-[11px] font-bold text-[var(--accent-ink)] tabular-nums">
                {trayCount}
              </span>
            )}
          </button>

          <Link
            href="/settings"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-pill)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors"
          >
            <User className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            <span>Retail</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
