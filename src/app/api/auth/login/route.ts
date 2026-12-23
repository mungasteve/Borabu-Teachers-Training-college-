/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { comparePassword, getAuthCookieOptions, signToken } from '@/lib/auth';
import { checkRateLimit, sanitizeEmail } from '@/lib/security';

export async function POST(req: Request) {
  try {
    // 1. Rate Limiting: Max 6 login attempts per minute per IP
    const rateLimit = checkRateLimit(req, {
      limit: 6,
      windowMs: 60 * 1000,
      keyPrefix: 'auth-login',
    });
    if (!rateLimit.allowed && rateLimit.errorResponse) {
      return rateLimit.errorResponse;
    }

    const body = await req.json();
    const { email: rawEmail, password } = body;

    // 2. Input Validation
    const { valid: emailValid, email } = sanitizeEmail(rawEmail);

    if (!emailValid || !password || typeof password !== 'string') {
      return NextResponse.json(
        { error: 'Valid email and password are required.' },
        { status: 400 }
      );
    }

    // 3. Look up user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password. If you have not registered yet, please create an account first.' },
        { status: 401 }
      );
    }

    // 4. Verify password
    const isMatch = comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: 'Invalid email or password. If you have not registered yet, please create an account first.' },
        { status: 401 }
      );
    }

    // 5. Generate secure JWT token
    const token = signToken({ userId: user.id, role: user.role });

    // 6. Security Audit Log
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
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An unexpected authentication error occurred.' },
      { status: 500 }
    );
  }
}
