import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeNextPath } from '@/lib/auth/safe-next';
import type { Database } from '@/types/database';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/catalog',
  '/orders',
  '/saved',
  '/settings',
];

const AUTH_ROUTES = ['/login', '/signup'];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function clearCookiesByName(names: string[], response: NextResponse) {
  for (const name of names) {
    response.cookies.set(name, '', { path: '/', maxAge: 0 });
  }
}

function applyResponseCookies(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value)
          );
        },
      },
    }
  );

  // Must run immediately after client creation to refresh expired tokens cleanly
  const { data } = await supabase.auth.getClaims();
  const hasClaims = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;
  const protectedRoute = isProtectedPath(pathname);
  const authRoute = isAuthRoute(pathname);

  let isAuthenticated = hasClaims;
  let staleCookieNames: string[] = [];

  // Verify live session against Auth server before enforcing redirects on portal/auth routes
  // so revoked/stale JWT cookies cannot trap /dashboard <-> /login in a 307 redirect loop.
  if (hasClaims && (protectedRoute || authRoute)) {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      isAuthenticated = false;
      staleCookieNames = request.cookies
        .getAll()
        .map((c) => c.name)
        .filter((name) => name.startsWith('sb-'));
      for (const name of staleCookieNames) {
        request.cookies.delete(name);
      }
      clearCookiesByName(staleCookieNames, supabaseResponse);
    }
  }

  if (!isAuthenticated && protectedRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.search = '';
    loginUrl.searchParams.set('next', `${pathname}${search}`);
    const redirectResponse = NextResponse.redirect(loginUrl);
    applyResponseCookies(supabaseResponse, redirectResponse);
    clearCookiesByName(staleCookieNames, redirectResponse);
    return redirectResponse;
  }

  if (isAuthenticated && authRoute) {
    const targetPath = sanitizeNextPath(
      request.nextUrl.searchParams.get('next'),
      '/dashboard'
    );
    const targetUrl = new URL(targetPath, request.url);
    const redirectResponse = NextResponse.redirect(targetUrl);
    applyResponseCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  return supabaseResponse;
}
