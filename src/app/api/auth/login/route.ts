/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { comparePassword, getAuthCookieOptions, signToken } from '@/lib/auth';
import { checkRateLimit, clearRateLimit, isRateLimited, sanitizeEmail } from '@/lib/security';

const LOGIN_FAIL_LIMIT = 10;
const LOGIN_FAIL_WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid login payload. Please try again.' },
        { status: 400 }
      );
    }

    const { email: rawEmail, password } = body as Record<string, unknown>;

    // 1. Input Validation
    const { valid: emailValid, email } = sanitizeEmail(rawEmail);
    if (!emailValid || !password || typeof password !== 'string') {
      return NextResponse.json(
        { error: 'Valid email and password are required.' },
        { status: 400 }
      );
    }

    // 2. Per-IP + per-email brute-force check (avoids locking out other students on shared campus Wi-Fi/NAT)
    const lockout = isRateLimited(req, {
      limit: LOGIN_FAIL_LIMIT,
      keyPrefix: 'auth-login-fail',
      keySuffix: email,
    });
    if (lockout.blocked && lockout.errorResponse) {
      return lockout.errorResponse;
    }

    // 3. Look up user (email is always normalized lowercase)
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      checkRateLimit(req, {
        limit: LOGIN_FAIL_LIMIT,
        windowMs: LOGIN_FAIL_WINDOW_MS,
        keyPrefix: 'auth-login-fail',
        keySuffix: email,
      });
      return NextResponse.json(
        { error: 'Invalid email or password. If you have not registered yet, please create an account first.' },
        { status: 401 }
      );
    }

    // 4. Verify password
    const isMatch = comparePassword(password, user.passwordHash);
    if (!isMatch) {
      checkRateLimit(req, {
        limit: LOGIN_FAIL_LIMIT,
        windowMs: LOGIN_FAIL_WINDOW_MS,
        keyPrefix: 'auth-login-fail',
        keySuffix: email,
      });
      return NextResponse.json(
        { error: 'Invalid email or password. If you have not registered yet, please create an account first.' },
        { status: 401 }
      );
    }

    // Clear failed-attempt counter on successful authentication
    clearRateLimit(req, { keyPrefix: 'auth-login-fail', keySuffix: email });

    // 5. Generate secure JWT token
    const token = signToken({ userId: user.id, role: user.role });

    // 6. Security Audit Log (non-fatal)
    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'login',
          entity: 'User',
          entityId: user.id,
        },
      });
    } catch (auditErr) {
      console.warn('Audit logging non-fatal error:', auditErr);
    }

    // 7. Return response with secure HttpOnly cookie (HTTPS iframe-compatible via SameSite=None; Secure; Partitioned)
    const response = NextResponse.json(
      {
        message: 'Login successful',
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    response.cookies.set('auth-token', token, getAuthCookieOptions(req));
    return response;
  } catch (error: unknown) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An unexpected authentication error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
