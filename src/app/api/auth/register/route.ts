/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthCookieOptions, hashPassword, signToken } from '@/lib/auth';
import {
  checkRateLimit,
  sanitizeEmail,
  sanitizeString,
  validatePasswordStrength,
  validatePhoneNumber,
} from '@/lib/security';
import { validateFullName } from '@/lib/validation';

function isUniqueEmailError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  if (err.code === 'P2002') return true;
  if (typeof err.message === 'string' && err.message.includes('UNIQUE constraint failed')) {
    return true;
  }
  return false;
}

function isTransientDbBusyError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  if (err.code === 'P1008' || err.code === 'P2034') return true;
  if (typeof err.message === 'string' && /SQLITE_BUSY|database is locked/i.test(err.message)) {
    return true;
  }
  return false;
}

export async function POST(req: Request) {
  try {
    // 1. Campus/NAT-safe rate limiting: max 25 registrations per 10 mins per IP
    const rateLimit = checkRateLimit(req, {
      limit: 25,
      windowMs: 10 * 60 * 1000,
      keyPrefix: 'auth-register',
    });
    if (!rateLimit.allowed && rateLimit.errorResponse) {
      return rateLimit.errorResponse;
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid registration payload. Please try submitting the form again.' },
        { status: 400 }
      );
    }

    const { fullName: rawName, email: rawEmail, phone: rawPhone, password } = body as Record<string, unknown>;

    // 2. Input Sanitization & Validation
    const nameCheck = validateFullName(sanitizeString(rawName));
    if (!nameCheck.valid) {
      return NextResponse.json(
        { error: nameCheck.error || 'Please enter a valid full name.' },
        { status: 400 }
      );
    }

    const emailCheck = sanitizeEmail(rawEmail);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { error: emailCheck.error || 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const phoneCheck = validatePhoneNumber(rawPhone, { label: 'Mobile phone number' });
    if (!phoneCheck.valid) {
      return NextResponse.json(
        { error: phoneCheck.error || 'Please enter a valid phone number.' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string') {
      return NextResponse.json({ error: 'Password is required.' }, { status: 400 });
    }

    const fullName = nameCheck.value;
    const email = emailCheck.email;
    const phone = phoneCheck.value;

    // 3. Password Strength Enforcement
    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      return NextResponse.json(
        { error: pwdCheck.message || 'Password does not meet strength requirements.' },
        { status: 400 }
      );
    }

    // 4. Create applicant user atomically (with duplicate email & transient lock handling)
    const passwordHash = hashPassword(password);
    let newUser;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        newUser = await prisma.user.create({
          data: {
            fullName,
            email,
            phone,
            passwordHash,
            role: 'applicant', // default role always enforced server-side
            isVerified: false,
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
          },
        });
        break;
      } catch (dbErr) {
        if (isUniqueEmailError(dbErr)) {
          return NextResponse.json(
            { error: 'An account with this email already exists. Please sign in instead.' },
            { status: 409 }
          );
        }
        if (attempt === 0 && isTransientDbBusyError(dbErr)) {
          await new Promise((r) => setTimeout(r, 120));
          continue;
        }
        throw dbErr;
      }
    }

    if (!newUser) {
      return NextResponse.json(
        { error: 'The portal is momentarily busy. Please try registering again.' },
        { status: 503 }
      );
    }

    // 5. Sign secure token
    const token = signToken({ userId: newUser.id, role: newUser.role });

    // 6. Audit Log (non-fatal)
    try {
      await prisma.auditLog.create({
        data: {
          actorId: newUser.id,
          action: 'register',
          entity: 'User',
          entityId: newUser.id,
        },
      });
    } catch (auditErr) {
      console.warn('Audit log creation error:', auditErr);
    }

    // 7. Return response with secure HttpOnly cookie (HTTPS iframe-compatible via SameSite=None; Secure; Partitioned)
    const response = NextResponse.json(
      {
        message: 'Registration successful',
        user: newUser,
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
    response.cookies.set('auth-token', token, getAuthCookieOptions(req));
    return response;
  } catch (error: unknown) {
    if (isUniqueEmailError(error)) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in instead.' },
        { status: 409 }
      );
    }
    if (isTransientDbBusyError(error)) {
      return NextResponse.json(
        { error: 'The portal is momentarily busy. Please try again in a few seconds.' },
        { status: 503 }
      );
    }
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Could not complete registration right now. Please try again.' },
      { status: 500 }
    );
  }
}
