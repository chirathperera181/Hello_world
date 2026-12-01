'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { sanitizeNextPath } from '@/lib/auth/safe-next';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/lib/store/toast-store';

function LoginFormContent() {
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get('next'), '/dashboard');
  const { notify } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    notify('Signed in', 'Welcome back to your propagation studio.', 'lime');
    // Full navigation ensures fresh session cookies bypass any pre-login prefetched 307 cache.
    window.location.assign(nextPath);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="h-16 border-b border-[var(--border-subtle)] px-6 flex items-center justify-between max-w-6xl w-full mx-auto">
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
        <Link
          href="/signup"
          className="rounded-full border border-[var(--border-strong)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
        >
          Create Account
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl">
          {/* Left studio animation video panel */}
          <div className="relative hidden md:flex items-center justify-center p-8 bg-[#0E1013] border-r border-[var(--border-subtle)]">
            <div className="relative w-full aspect-square max-w-[340px] overflow-hidden rounded-2xl bg-[#0E1013]">
              <video
                src="/rooted-studio-animation.webm"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                aria-label="Rooted Studio organic animation"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Right login form */}
          <div className="p-8 sm:p-10 flex flex-col justify-center space-y-6">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">
                Welcome back
              </p>
              <h1 className="mt-1 font-display text-2xl text-[var(--text-primary)]">
                Sign in
              </h1>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@conservatory.studio"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:border-[var(--accent-lime)] focus:outline-none pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:border-[var(--accent-lime)] focus:outline-none pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-[var(--status-coral)]/40 bg-[var(--status-coral)]/10 px-3.5 py-2.5 text-xs text-[var(--status-coral)]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] disabled:opacity-50 py-3 text-xs font-semibold text-[var(--accent-ink)] transition-colors"
              >
                {loading ? 'Verifying session...' : 'Sign in to Portal'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            <p className="text-center text-xs text-[var(--text-secondary)]">
              New to Rooted Studio?{' '}
              <Link
                href={`/signup${nextPath !== '/dashboard' ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
                className="font-semibold text-[var(--accent-lime)] hover:underline"
              >
                Create a client account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-xs text-[var(--text-secondary)]">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
