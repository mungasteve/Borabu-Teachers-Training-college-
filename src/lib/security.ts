import { NextRequest, NextResponse } from 'next/server';
import { validateEmail, validatePassword, validatePhone } from './validation';

/**
 * In-Memory Sliding Window Rate Limiter
 * Tracks requests per IP address to mitigate brute-force and DDoS attempts.
 */
interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up stale IP records periodically to prevent memory leaks
if (typeof setInterval !== 'undefined') {
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      if (record.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }, 3 * 60 * 1000);
  if (typeof cleanupTimer === 'object' && cleanupTimer !== null && 'unref' in cleanupTimer) {
    (cleanupTimer as { unref: () => void }).unref();
  }
}

export interface RateLimitTier {
  limit: number;
  windowMs: number;
  keyPrefix: string;
}

export const RATE_LIMIT_TIERS = {
  AUTH: { limit: 60, windowMs: 15 * 60 * 1000, keyPrefix: 'rl:auth' }, // 60 reqs per 15 mins per IP (NAT/campus-safe)
  PAYMENT: { limit: 20, windowMs: 60 * 1000, keyPrefix: 'rl:pay' }, // 20 reqs per minute
  SUBMIT: { limit: 25, windowMs: 60 * 1000, keyPrefix: 'rl:sub' }, // 25 reqs per minute
  VERIFY: { limit: 40, windowMs: 60 * 1000, keyPrefix: 'rl:ver' }, // 40 reqs per minute
  GENERAL: { limit: 150, windowMs: 60 * 1000, keyPrefix: 'rl:gen' }, // 150 reqs per minute
};

function getClientIp(req: Request | NextRequest): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  return forwardedFor ? forwardedFor.split(',')[0].trim() : realIp || '127.0.0.1';
}

function buildRateLimitResponse(limit: number, record: RateLimitRecord): NextResponse {
  const resetInSec = Math.max(1, Math.ceil((record.resetAt - Date.now()) / 1000));
  return NextResponse.json(
    {
      error: `Too many attempts. Please wait ${resetInSec} seconds and try again.`,
      retryAfter: resetInSec,
    },
    {
      status: 429,
      headers: {
        'Retry-After': resetInSec.toString(),
        'X-RateLimit-Limit': limit.toString(),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': Math.ceil(record.resetAt / 1000).toString(),
      },
    }
  );
}

export function checkRateLimit(
  req: Request | NextRequest,
  options: {
    limit?: number;
    windowMs?: number;
    keyPrefix?: string;
    keySuffix?: string;
  } = {}
): { allowed: boolean; remaining: number; resetInSec: number; limit: number; errorResponse?: NextResponse } {
  const limit = options.limit || RATE_LIMIT_TIERS.GENERAL.limit;
  const windowMs = options.windowMs || RATE_LIMIT_TIERS.GENERAL.windowMs;
  const prefix = options.keyPrefix || RATE_LIMIT_TIERS.GENERAL.keyPrefix;
  const ip = getClientIp(req);
  const key = options.keySuffix ? `${prefix}:${ip}:${options.keySuffix}` : `${prefix}:${ip}`;
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || record.resetAt <= now) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return {
      allowed: true,
      remaining: limit - 1,
      resetInSec: Math.ceil(windowMs / 1000),
      limit,
    };
  }

  if (record.count >= limit) {
    const resetInSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      resetInSec,
      limit,
      errorResponse: buildRateLimitResponse(limit, record),
    };
  }

  record.count += 1;
  return {
    allowed: true,
    remaining: limit - record.count,
    resetInSec: Math.ceil((record.resetAt - now) / 1000),
    limit,
  };
}

export function isRateLimited(
  req: Request | NextRequest,
  options: { limit: number; keyPrefix: string; keySuffix?: string }
): { blocked: boolean; errorResponse?: NextResponse } {
  const ip = getClientIp(req);
  const key = options.keySuffix ? `${options.keyPrefix}:${ip}:${options.keySuffix}` : `${options.keyPrefix}:${ip}`;
  const record = rateLimitStore.get(key);
  if (!record || record.resetAt <= Date.now()) {
    return { blocked: false };
  }
  if (record.count >= options.limit) {
    return { blocked: true, errorResponse: buildRateLimitResponse(options.limit, record) };
  }
  return { blocked: false };
}

export function clearRateLimit(
  req: Request | NextRequest,
  options: { keyPrefix: string; keySuffix?: string }
): void {
  const ip = getClientIp(req);
  const key = options.keySuffix ? `${options.keyPrefix}:${ip}:${options.keySuffix}` : `${options.keyPrefix}:${ip}`;
  rateLimitStore.delete(key);
}

/**
 * XSS & HTML Injection Sanitization
 * Strips script tags, iframes, dangerous URI schemes, and control characters.
 */
export function sanitizeString(input: unknown): string {
  if (typeof input !== 'string') return '';

  return input
    .replace(/\0/g, '') // remove null bytes
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // remove <script>
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '') // remove <iframe>
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '') // remove <object>
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '') // remove <embed>
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '') // remove <style>
    .replace(/javascript:/gi, '') // remove javascript: URI scheme
    .replace(/vbscript:/gi, '') // remove vbscript: URI scheme
    .replace(/data:text\/html/gi, '') // remove inline data HTML
    .replace(/onload\s*=/gi, '')
    .replace(/onerror\s*=/gi, '')
    .replace(/onclick\s*=/gi, '')
    .replace(/onmouseover\s*=/gi, '')
    .replace(/onfocus\s*=/gi, '')
    .replace(/onblur\s*=/gi, '')
    .trim();
}

/**
 * Sanitizes all string values in an object recursively.
 */
export function sanitizeObject<T>(obj: T): T {
  if (typeof obj === 'string') {
    return sanitizeString(obj) as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item)) as unknown as T;
  }
  if (obj !== null && typeof obj === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      cleaned[sanitizeString(key)] = sanitizeObject(value);
    }
    return cleaned as T;
  }
  return obj;
}

/**
 * Email validation & sanitization conforming to strict RFC 5322 subset + domain/TLD checks
 */
export function sanitizeEmail(email: unknown): { valid: boolean; email: string; error?: string } {
  const result = validateEmail(email);
  return { valid: result.valid, email: result.value, error: result.error };
}

/**
 * Kenyan & International Phone Number Sanitizer
 */
export function sanitizePhone(phone: unknown): string {
  const result = validatePhone(phone);
  return result.value;
}

export function validatePhoneNumber(
  phone: unknown,
  options?: { allowInternational?: boolean; allowLandline?: boolean; label?: string }
) {
  return validatePhone(phone, options);
}

/**
 * KCSE Index Number Sanitizer
 */
export function sanitizeIndexNo(indexNo: unknown): string {
  if (typeof indexNo !== 'string') return '';
  return indexNo.replace(/[^0-9/]/g, '').slice(0, 16);
}

/**
 * Password Strength Validation
 * Enforces minimum 8 characters, with letters and numbers.
 */
export function validatePasswordStrength(password: unknown): { valid: boolean; message?: string } {
  const result = validatePassword(password);
  return { valid: result.valid, message: result.error };
}

/**
 * CSRF / Origin Validation for State-Changing Requests (POST, PUT, PATCH, DELETE)
 * Verifies Origin and Referer headers against the host and trusted origins.
 */
export function validateCsrfRequest(req: Request | NextRequest): { valid: boolean; reason?: string } {
  const method = req.method.toUpperCase();
  const stateChangingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];

  // Safe methods (GET, HEAD, OPTIONS) do not require CSRF origin validation
  if (!stateChangingMethods.includes(method)) {
    return { valid: true };
  }

  // Extract Host & X-Forwarded-Host safely (first comma-separated entry)
  const normalizeHost = (value: string | null) =>
    value
      ? value
          .split(',')[0]
          .trim()
          .replace(/:(80|443)$/, '')
          .toLowerCase()
      : '';

  const hostList = [
    normalizeHost(req.headers.get('x-forwarded-host')),
    normalizeHost(req.headers.get('host')),
  ].filter(Boolean);

  const isLocalDevHost = (host: string) =>
    process.env.NODE_ENV !== 'production' &&
    (host === 'localhost' ||
      host.startsWith('localhost:') ||
      host === '127.0.0.1' ||
      host.startsWith('127.0.0.1:'));

  const isAllowedHeaderUrl = (rawValue: string): { ok: boolean; host?: string } => {
    const parsed = new URL(rawValue);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, host: parsed.host };
    }
    const candidateHost = parsed.host.replace(/:(80|443)$/, '').toLowerCase();
    const exactMatch = hostList.includes(candidateHost);
    if (exactMatch || isLocalDevHost(candidateHost)) {
      return { ok: true, host: candidateHost };
    }
    return { ok: false, host: candidateHost };
  };

  // Extract Origin
  const origin = req.headers.get('origin');
  if (origin) {
    try {
      const check = isAllowedHeaderUrl(origin);
      if (check.ok) {
        return { valid: true };
      }
      return { valid: false, reason: `Origin '${check.host || 'unknown'}' is not recognized.` };
    } catch {
      return { valid: false, reason: 'Malformed Origin header provided.' };
    }
  }

  // Extract Referer (fallback check)
  const referer = req.headers.get('referer');
  if (referer) {
    try {
      const check = isAllowedHeaderUrl(referer);
      if (check.ok) {
        return { valid: true };
      }
      return { valid: false, reason: `Referer '${check.host || 'unknown'}' is not recognized.` };
    } catch {
      return { valid: false, reason: 'Malformed Referer header provided.' };
    }
  }

  return { valid: true };
}

export function validateCsrfOrigin(req: Request): boolean {
  return validateCsrfRequest(req).valid;
}
