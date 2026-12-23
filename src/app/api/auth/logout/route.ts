/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { getAuthCookieOptions } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const response = NextResponse.json(
      { message: 'Logged out successfully' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    const primary = getAuthCookieOptions(req, 0);
    // Clear auth cookie with matching flags (SameSite/Secure/Partitioned/Path)
    response.cookies.set('auth-token', '', primary);
    // Also append a non-partitioned Lax expiry header so stale local HTTP cookies are cleared too
    if (primary.sameSite === 'none') {
      response.headers.append(
        'Set-Cookie',
        'auth-token=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax'
      );
    } else {
      response.headers.append(
        'Set-Cookie',
        'auth-token=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned'
      );
    }
    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'Internal server error during logout.' },
      { status: 500 }
    );
  }
}
