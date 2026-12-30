import crypto from 'node:crypto';
import {
  ALLOWED_BLOB_HOST_SUFFIX,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from './constants';

const SESSION_KEY_CONTEXT = 'dropvault-session-hmac-v1';
const LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

function getAdminPasscode(): string | null {
  const value = process.env.ADMIN_PASSCODE;
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }
  return value;
}

export function isAuthConfigured(): boolean {
  return getAdminPasscode() !== null;
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function getSessionSecret(passcode: string): Buffer {
  return crypto
    .createHmac('sha256', passcode)
    .update(SESSION_KEY_CONTEXT, 'utf8')
    .digest();
}

/**
 * Constant-time comparison against ADMIN_PASSCODE using fixed-length SHA-256 digests
 * so neither content nor passcode length leaks via timing.
 */
export function verifyPasscode(candidate: unknown): boolean {
  const expected = getAdminPasscode();
  if (!expected || typeof candidate !== 'string' || candidate.length === 0) {
    return false;
  }

  const expectedDigest = sha256(expected);
  const candidateDigest = sha256(candidate);
  return crypto.timingSafeEqual(expectedDigest, candidateDigest);
}

/**
 * Creates a stateless HMAC-SHA256 signed session token bound to ADMIN_PASSCODE.
 * Rotating ADMIN_PASSCODE automatically invalidates all existing session tokens.
 */
export function createSessionToken(): string | null {
  const passcode = getAdminPasscode();
  if (!passcode) return null;

  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const nonce = crypto.randomBytes(16).toString('base64url');
  const payload = Buffer.from(`${expiresAt}.${nonce}`, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret(passcode))
    .update(payload, 'utf8')
    .digest('base64url');

  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | null | undefined): boolean {
  const passcode = getAdminPasscode();
  if (!passcode || !token || typeof token !== 'string') {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;
  if (!payload || !signature) return false;

  const expectedSignature = crypto
    .createHmac('sha256', getSessionSecret(passcode))
    .update(payload, 'utf8')
    .digest();

  let providedSignature: Buffer;
  try {
    providedSignature = Buffer.from(signature, 'base64url');
  } catch {
    return false;
  }

  if (expectedSignature.length !== providedSignature.length) {
    return false;
  }

  if (!crypto.timingSafeEqual(expectedSignature, providedSignature)) {
    return false;
  }

  try {
    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    const [expiresAtStr] = decoded.split('.');
    const expiresAt = Number(expiresAtStr);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getSessionTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const separatorIdx = pair.indexOf('=');
    if (separatorIdx === -1) continue;
    const key = pair.slice(0, separatorIdx).trim();
    if (key === SESSION_COOKIE_NAME) {
      const rawValue = pair.slice(separatorIdx + 1).trim();
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }

  return null;
}

export function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  return (
    forwardedProto === 'https' ||
    request.url.startsWith('https://') ||
    process.env.VERCEL === '1'
  );
}

export function buildSessionCookieHeader(token: string, secure = false): string {
  const attributes = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];

  if (secure) {
    attributes.push('Secure');
  }

  return attributes.join('; ');
}

export function buildClearSessionCookieHeader(secure = false): string {
  const attributes = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];

  if (secure) {
    attributes.push('Secure');
  }

  return attributes.join('; ');
}

export type AuthCheckResult =
  | { ok: true; via: 'passcode' | 'session' }
  | { ok: false; status: number; error: string };

/**
 * Authorizes an upload or delete request server-side.
 * - If an explicit passcode is supplied, it MUST match ADMIN_PASSCODE (no fallback to session cookie).
 * - Otherwise, the request must carry a valid HttpOnly HMAC-signed session cookie.
 */
export function authorizeRequest(
  request: Request,
  explicitPasscode: unknown,
): AuthCheckResult {
  if (!isAuthConfigured()) {
    return {
      ok: false,
      status: 500,
      error: 'Server is missing ADMIN_PASSCODE configuration.',
    };
  }

  const hasExplicitPasscode =
    explicitPasscode !== undefined &&
    explicitPasscode !== null &&
    explicitPasscode !== '';

  if (hasExplicitPasscode) {
    if (verifyPasscode(explicitPasscode)) {
      return { ok: true, via: 'passcode' };
    }
    return {
      ok: false,
      status: 401,
      error: 'Invalid administrator passcode.',
    };
  }

  const sessionToken = getSessionTokenFromRequest(request);
  if (verifySessionToken(sessionToken)) {
    return { ok: true, via: 'session' };
  }

  return {
    ok: false,
    status: 401,
    error: 'Unauthorized request. Please authenticate and try again.',
  };
}

/**
 * Strictly validates that a URL is an HTTPS Vercel Blob URL under
 * `*.blob.vercel-storage.com` with a non-empty object path and no credentials.
 */
export function validateBlobUrl(
  rawUrl: unknown,
): { ok: true; url: string } | { ok: false; error: string } {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return { ok: false, error: 'A valid Blob URL is required.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'The provided URL is malformed.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Blob URL must use HTTPS.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Blob URL must not contain embedded credentials.' };
  }

  if (parsed.port !== '') {
    return { ok: false, error: 'Blob URL must use the standard HTTPS port.' };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname.endsWith(ALLOWED_BLOB_HOST_SUFFIX)) {
    return {
      ok: false,
      error: 'URL domain is not allowed. Only *.blob.vercel-storage.com URLs can be deleted.',
    };
  }

  const subdomainPart = hostname.slice(0, -ALLOWED_BLOB_HOST_SUFFIX.length);
  const labels = subdomainPart.split('.');
  if (
    subdomainPart.length === 0 ||
    labels.length === 0 ||
    labels.some((label) => !LABEL_PATTERN.test(label))
  ) {
    return {
      ok: false,
      error: 'Invalid Vercel Blob hostname.',
    };
  }

  if (!parsed.pathname || parsed.pathname === '/' || parsed.pathname.includes('..')) {
    return {
      ok: false,
      error: 'Blob URL must point to a valid uploaded file path.',
    };
  }

  if (parsed.hash) {
    return {
      ok: false,
      error: 'Blob URL must not contain a URL fragment.',
    };
  }

  return { ok: true, url: `${parsed.origin}${parsed.pathname}` };
}
