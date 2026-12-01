import Image from 'next/image';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4">
      <div className="max-w-md w-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#191E22]">
          <Image
            src="/logo-mark.png"
            alt="Rooted Studio logo"
            width={48}
            height={48}
            className="h-12 w-12 object-cover"
          />
        </div>
        <div>
          <p className="font-mono text-xs text-[var(--accent-lime)]">404</p>
          <h1 className="mt-1 font-display text-xl text-[var(--text-primary)]">
            Product route not found
          </h1>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            The greenhouse path you requested does not exist or has been relocated.
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-full bg-[var(--accent-lime)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)]"
          >
            Back to Dashboard
          </Link>
          <Link
            href="/catalog"
            className="rounded-full border border-[var(--border-strong)] px-5 py-2.5 text-xs font-medium text-[var(--text-primary)]"
          >
            Open Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
