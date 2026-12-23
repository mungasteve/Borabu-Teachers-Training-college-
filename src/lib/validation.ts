/**
 * Shared client & server validation helpers for user data.
 * Zero Node-only imports so both React client forms and API routes use identical rules.
 */

export interface ValidationResult<T = string> {
  valid: boolean;
  value: T;
  error?: string;
}

const DISALLOWED_DUMMY_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'invalid',
  'localhost',
]);

/**
 * Validates and normalizes an email address (RFC 5322 subset + strict domain/TLD checks).
 */
export function validateEmail(raw: unknown): ValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Email address is required.' };
  }

  const email = raw.trim().toLowerCase();
  if (!email) {
    return { valid: false, value: '', error: 'Email address is required.' };
  }

  if (email.length > 254) {
    return { valid: false, value: email, error: 'Email address must not exceed 254 characters.' };
  }

  if (/\s/.test(email)) {
    return { valid: false, value: email, error: 'Email address must not contain spaces.' };
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return { valid: false, value: email, error: 'Enter a valid email address (e.g. name@gmail.com).' };
  }

  const [local, domain] = parts;
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return { valid: false, value: email, error: 'Enter a valid email address before the @ symbol.' };
  }

  const localRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
  if (!localRegex.test(local)) {
    return { valid: false, value: email, error: 'Email address contains invalid characters.' };
  }

  if (
    !domain ||
    domain.length > 253 ||
    domain.startsWith('.') ||
    domain.endsWith('.') ||
    domain.includes('..') ||
    !domain.includes('.')
  ) {
    return { valid: false, value: email, error: 'Enter a valid email domain (e.g. name@gmail.com).' };
  }

  const labels = domain.split('.');
  const labelRegex = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  for (const label of labels) {
    if (!labelRegex.test(label)) {
      return { valid: false, value: email, error: 'Enter a valid email domain (e.g. name@gmail.com).' };
    }
  }

  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,24}$/.test(tld)) {
    return { valid: false, value: email, error: 'Email domain must end with a valid extension (e.g. .com, .co.ke).' };
  }

  if (DISALLOWED_DUMMY_EMAIL_DOMAINS.has(domain)) {
    return { valid: false, value: email, error: 'Please use a real, reachable email address.' };
  }

  return { valid: true, value: email };
}

/**
 * Validates and normalizes Kenyan mobile numbers (Safaricom, Airtel, Telkom, Equitel)
 * and optionally Kenyan landlines or international E.164 numbers.
 */
export function validatePhone(
  raw: unknown,
  options: { allowInternational?: boolean; allowLandline?: boolean; label?: string } = {}
): ValidationResult {
  const label = options.label || 'Phone number';
  const allowInternational = options.allowInternational ?? true;
  const allowLandline = options.allowLandline ?? true;

  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: `${label} is required.` };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, value: '', error: `${label} is required.` };
  }

  // Reject letters or unexpected punctuation
  if (/[^0-9+\s().-]/.test(trimmed)) {
    return {
      valid: false,
      value: trimmed,
      error: `${label} must contain only digits (e.g. 0712 345 678 or +254712345678).`,
    };
  }

  // Collapse formatting characters; allow only a single leading '+'
  const compact = trimmed.replace(/[\s().-]/g, '');
  if ((compact.match(/\+/g) || []).length > 1 || (compact.includes('+') && !compact.startsWith('+'))) {
    return { valid: false, value: trimmed, error: `Enter a valid ${label.toLowerCase()}.` };
  }

  let normalized = compact;
  if (normalized.startsWith('00')) {
    normalized = '+' + normalized.slice(2);
  }

  // Kenyan mobile prefixes: 07XXXXXXXX, 01XXXXXXXX, 7XXXXXXXX, 1XXXXXXXX, 2547..., +2547..., 2541..., +2541...
  if (/^0(7|1)\d{8}$/.test(normalized)) {
    normalized = '+254' + normalized.slice(1);
  } else if (/^(7|1)\d{8}$/.test(normalized)) {
    normalized = '+254' + normalized;
  } else if (/^254(7|1)\d{8}$/.test(normalized)) {
    normalized = '+' + normalized;
  } else if (/^0[2-6]\d{7,8}$/.test(normalized) && allowLandline) {
    // Kenyan regional landline (e.g. 020..., 058...)
    normalized = '+254' + normalized.slice(1);
  } else if (/^254[2-6]\d{7,8}$/.test(normalized) && allowLandline) {
    normalized = '+' + normalized;
  }

  // Final check for normalized Kenyan mobile
  if (/^\+254(7|1)\d{8}$/.test(normalized)) {
    const subscriber = normalized.slice(5); // last 8 digits
    // Reject obvious placeholder/repeated numbers like 0700000000, 0711111111, 0712345678? (allow 12345678 only? Wait, real people type 0712345678 in demos, so only reject all-same-digit!)
    if (/^(\d)\1{7}$/.test(subscriber)) {
      return {
        valid: false,
        value: normalized,
        error: `Enter a real Kenyan mobile number — repeated digits are not valid.`,
      };
    }
    return { valid: true, value: normalized };
  }

  // Final check for normalized Kenyan landline
  if (allowLandline && /^\+254[2-6]\d{7,8}$/.test(normalized)) {
    return { valid: true, value: normalized };
  }

  // International E.164 fallback (non-Kenya)
  if (
    allowInternational &&
    !normalized.startsWith('+254') &&
    /^\+[1-9]\d{6,14}$/.test(normalized)
  ) {
    const digitsOnly = normalized.slice(1);
    if (/^(\d)\1+$/.test(digitsOnly)) {
      return { valid: false, value: normalized, error: `Enter a valid ${label.toLowerCase()}.` };
    }
    return { valid: true, value: normalized };
  }

  return {
    valid: false,
    value: trimmed,
    error: `Enter a valid Kenyan mobile number (e.g. 0712345678, 0112345678, or +254712345678).`,
  };
}

/**
 * Validates an applicant or contact full name.
 */
export function validateFullName(raw: unknown): ValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Full name is required.' };
  }
  const value = raw.replace(/\s+/g, ' ').trim();
  if (value.length < 3) {
    return { valid: false, value, error: 'Please enter your full name (at least 3 characters).' };
  }
  if (value.length > 120) {
    return { valid: false, value, error: 'Full name must not exceed 120 characters.' };
  }
  if (!/[a-zA-Z]/.test(value)) {
    return { valid: false, value, error: 'Full name must contain letters.' };
  }
  if (/[<>]/.test(value)) {
    return { valid: false, value, error: 'Full name contains invalid characters.' };
  }
  return { valid: true, value };
}

/**
 * Validates Kenyan National ID / Birth Certificate entry number (7-10 digits).
 */
export function validateKenyanIdNumber(raw: unknown): ValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'ID / Birth Certificate number is required.' };
  }
  const value = raw.trim();
  if (!/^\d{7,10}$/.test(value)) {
    return {
      valid: false,
      value,
      error: 'Enter a valid National ID or Birth Certificate number (7 to 10 digits).',
    };
  }
  if (/^(\d)\1+$/.test(value)) {
    return { valid: false, value, error: 'Enter a valid National ID / Birth Certificate number.' };
  }
  return { valid: true, value };
}

/**
 * Validates password strength (min 8 chars, at least one letter and one number).
 */
export function validatePassword(raw: unknown): ValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Password is required.' };
  }
  if (raw.length < 8) {
    return { valid: false, value: '', error: 'Password must be at least 8 characters long.' };
  }
  if (raw.length > 128) {
    return { valid: false, value: '', error: 'Password must not exceed 128 characters.' };
  }
  if (!/[a-zA-Z]/.test(raw) || !/[0-9]/.test(raw)) {
    return {
      valid: false,
      value: '',
      error: 'Password must contain at least one letter and one number.',
    };
  }
  return { valid: true, value: raw };
}
