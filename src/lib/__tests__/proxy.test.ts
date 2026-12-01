import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const getClaimsMock = vi.fn();
const getUserMock = vi.fn();

vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({
    auth: {
      getClaims: getClaimsMock,
      getUser: getUserMock,
    },
  }),
}));

import { updateSession } from '@/lib/supabase/proxy';

describe('Auth Proxy Session Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  });

  it('redirects unauthenticated visitors on /dashboard to /login?next=%2Fdashboard', async () => {
    getClaimsMock.mockResolvedValue({ data: null });

    const req = new NextRequest('http://localhost:3000/dashboard');
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/login?next=%2Fdashboard'
    );
    expect(getUserMock).not.toHaveBeenCalled();
  });

  it('allows unauthenticated visitors onto /login', async () => {
    getClaimsMock.mockResolvedValue({ data: null });

    const req = new NextRequest('http://localhost:3000/login?next=%2Fdashboard');
    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it('clears stale sb-* cookies and avoids a 307 redirect loop when JWT claims exist but getUser rejects session', async () => {
    getClaimsMock.mockResolvedValue({
      data: { claims: { sub: 'user-123' } },
    });
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: { message: 'session_not_found' },
    });

    const dashReq = new NextRequest('http://localhost:3000/dashboard', {
      headers: {
        cookie: 'sb-gzsvsddqlcandpmuleol-auth-token=stale-jwt',
      },
    });
    const dashRes = await updateSession(dashReq);

    expect(dashRes.status).toBe(307);
    expect(dashRes.headers.get('location')).toBe(
      'http://localhost:3000/login?next=%2Fdashboard'
    );
    expect(
      dashRes.cookies.get('sb-gzsvsddqlcandpmuleol-auth-token')?.maxAge
    ).toBe(0);

    const loginReq = new NextRequest(
      'http://localhost:3000/login?next=%2Fdashboard',
      {
        headers: {
          cookie: 'sb-gzsvsddqlcandpmuleol-auth-token=stale-jwt',
        },
      }
    );
    const loginRes = await updateSession(loginReq);

    expect(loginRes.status).toBe(200);
    expect(loginRes.headers.get('location')).toBeNull();
    expect(
      loginRes.cookies.get('sb-gzsvsddqlcandpmuleol-auth-token')?.maxAge
    ).toBe(0);
  });

  it('redirects verified live sessions on /login to safe next path and allows /dashboard', async () => {
    getClaimsMock.mockResolvedValue({
      data: { claims: { sub: 'user-123' } },
    });
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-123' } },
      error: null,
    });

    const loginReq = new NextRequest(
      'http://localhost:3000/login?next=%2Fcatalog',
      {
        headers: {
          cookie: 'sb-gzsvsddqlcandpmuleol-auth-token=valid-jwt',
        },
      }
    );
    const loginRes = await updateSession(loginReq);

    expect(loginRes.status).toBe(307);
    expect(loginRes.headers.get('location')).toBe(
      'http://localhost:3000/catalog'
    );

    const dashReq = new NextRequest('http://localhost:3000/dashboard', {
      headers: {
        cookie: 'sb-gzsvsddqlcandpmuleol-auth-token=valid-jwt',
      },
    });
    const dashRes = await updateSession(dashReq);

    expect(dashRes.status).toBe(200);
    expect(dashRes.headers.get('location')).toBeNull();
  });
});
