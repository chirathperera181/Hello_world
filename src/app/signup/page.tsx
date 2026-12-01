'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Lock, Mail, User } from 'lucide-react';
import { sanitizeNextPath } from '@/lib/auth/safe-next';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/lib/store/toast-store';

function SignupFormContent() {
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get('next'), '/dashboard');
  const { notify } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your name or conservatory title.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const origin = window.location.origin;

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      notify('Account created', 'Welcome to Rooted Studio.', 'lime');
      window.location.assign(nextPath);
      return;
    }

    setAwaitingConfirm(true);
    setLoading(false);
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
          href="/login"
          className="rounded-full border border-[var(--border-strong)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)] transition-colors"
        >
          Sign In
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

          <div className="p-8 sm:p-10 flex flex-col justify-center space-y-6">
            {awaitingConfirm ? (
              <div className="space-y-4 text-center py-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h1 className="font-display text-xl text-[var(--text-primary)]">
                  Verify your email
                </h1>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  We sent a confirmation link to <strong className="text-[var(--text-primary)]">{email}</strong>. Click it to unlock your propagation workspace.
                </p>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] px-5 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-lime)]"
                >
                  Back to Sign In
                </Link>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Join Rooted Studio
                  </p>
                  <h1 className="mt-1 font-display text-2xl text-[var(--text-primary)]">
                    Create account
                  </h1>
                </div>

                <form onSubmit={handleSignup} className="space-y-4">
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Name or Conservatory
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                      <input
                        id="signup-name"
                        name="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Elena Vance"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:border-[var(--accent-lime)] focus:outline-none pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                      <input
                        id="signup-email"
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
                      htmlFor="signup-password"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Password (8+ characters)
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                      <input
                        id="signup-password"
                        name="password"
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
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
                    {loading ? 'Creating studio...' : 'Create Client Account'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>

                <p className="text-center text-xs text-[var(--text-secondary)]">
                  Already have an account?{' '}
                  <Link
                    href="/login"
                    className="font-semibold text-[var(--accent-lime)] hover:underline"
                  >
                    Sign in
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-xs text-[var(--text-secondary)]">
          Loading sign-up...
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  );
}
