import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { prisma } from './db';

const globalForAuth = globalThis as unknown as { __bttcJwtSecret?: string };

export function isHttpsRequest(req?: Request): boolean {
  if (!req) return process.env.NODE_ENV === 'production';
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase();
  if (forwardedProto === 'https') return true;
  if (req.headers.get('x-forwarded-ssl')?.trim().toLowerCase() === 'on') return true;
  const origin = req.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).protocol === 'https:') return true;
    } catch {
      // ignore malformed origin
    }
  }
  const referer = req.headers.get('referer');
  if (referer) {
    try {
      if (new URL(referer).protocol === 'https:') return true;
    } catch {
      // ignore malformed referer
    }
  }
  try {
    if (new URL(req.url).protocol === 'https:') return true;
  } catch {
    return process.env.NODE_ENV === 'production';
  }
  return false;
}

export function getAuthCookieOptions(req?: Request, maxAge = 7 * 24 * 60 * 60) {
  const https = isHttpsRequest(req);
  if (https) {
    return {
      httpOnly: true,
      secure: true,
      sameSite: 'none' as const,
      partitioned: true,
      maxAge,
      path: '/',
    };
  }
  return {
    httpOnly: true,
    secure: false,
    sameSite: 'lax' as const,
    maxAge,
    path: '/',
  };
}

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!globalForAuth.__bttcJwtSecret) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('SECURITY WARNING: JWT_SECRET environment variable is not set or too short. Using an ephemeral random signing key (sessions will reset on restart). Set JWT_SECRET in your deployment environment.');
    }
    globalForAuth.__bttcJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForAuth.__bttcJwtSecret;
}

export function hashPassword(password: string): string {
  const salt = bcrypt.genSaltSync(12); // Strengthen salt rounds to 12
  return bcrypt.hashSync(password, salt);
}

export function comparePassword(password: string, hash: string): boolean {
  if (!password || !hash) return false;
  return bcrypt.compareSync(password, hash);
}

export function signToken(payload: { userId: string; role: string }): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: '7d',
    algorithm: 'HS256',
  });
}

export function verifyToken(token: string): { userId: string; role: string } | null {
  try {
    if (!token || typeof token !== 'string') return null;
    return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] }) as { userId: string; role: string };
  } catch (error) {
    return null;
  }
}

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return null;

    const payload = verifyToken(token);
    if (!payload || !payload.userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
      },
    });

    return user;
  } catch (error) {
    return null;
  }
}

/**
 * Requires a user session with specific allowed roles (RBAC Guard)
 */
export async function requireAuth(allowedRoles?: string[]) {
  const user = await getSessionUser();
  if (!user) {
    return { authorized: false, status: 401, error: 'Authentication required. Please sign in.' };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return { authorized: false, status: 403, error: 'Forbidden: Insufficient privileges.' };
  }

  return { authorized: true, user };
}
