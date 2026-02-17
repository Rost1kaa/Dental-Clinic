import 'server-only';

import {createHmac, timingSafeEqual} from 'node:crypto';

export const ADMIN_SESSION_COOKIE_NAME = 'admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 8;

type AdminTokenPayload = {
  iat: number;
  exp: number;
};

function getAdminSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? '';
  if (!secret) {
    return null;
  }

  return secret;
}

function signPayload(payloadBase64: string, secret: string): string {
  return createHmac('sha256', secret).update(payloadBase64).digest('base64url');
}

function safeStringEquals(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function signAdminToken(now = Date.now()): string | null {
  const secret = getAdminSessionSecret();
  if (!secret) {
    return null;
  }

  const issuedAtSeconds = Math.floor(now / 1000);
  const payload: AdminTokenPayload = {
    iat: issuedAtSeconds,
    exp: issuedAtSeconds + SESSION_TTL_SECONDS,
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(payloadBase64, secret);
  return `${payloadBase64}.${signature}`;
}

export function verifyAdminToken(
  token: string | undefined | null,
  now = Date.now()
): AdminTokenPayload | null {
  if (!token) {
    return null;
  }

  const secret = getAdminSessionSecret();
  if (!secret) {
    return null;
  }

  const [payloadBase64, providedSignature] = token.split('.');
  if (!payloadBase64 || !providedSignature) {
    return null;
  }

  const expectedSignature = signPayload(payloadBase64, secret);
  if (!safeStringEquals(providedSignature, expectedSignature)) {
    return null;
  }

  let payload: AdminTokenPayload;
  try {
    payload = JSON.parse(
      Buffer.from(payloadBase64, 'base64url').toString('utf8')
    ) as AdminTokenPayload;
  } catch {
    return null;
  }

  if (!Number.isFinite(payload.iat) || !Number.isFinite(payload.exp)) {
    return null;
  }

  const nowSeconds = Math.floor(now / 1000);
  if (payload.exp <= nowSeconds) {
    return null;
  }

  return payload;
}

export function getAdminSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}
