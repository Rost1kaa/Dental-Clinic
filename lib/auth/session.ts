import 'server-only';

import {createHmac, randomBytes, timingSafeEqual} from 'crypto';
import {cookies} from 'next/headers';
import {getAdminCredentialsOrThrow} from './config';
import {ADMIN_SESSION_COOKIE} from './constants';

type AdminSessionPayload = {
  username: string;
  issuedAt: number;
  expiresAt: number;
  nonce: string;
};

const SESSION_TTL_SECONDS = 60 * 60 * 8;

function getSessionSigningSecret(): Buffer {
  const {passwordHash} = getAdminCredentialsOrThrow();
  return Buffer.from(passwordHash, 'utf8');
}

function sign(payloadBase64: string): string {
  return createHmac('sha256', getSessionSigningSecret())
    .update(payloadBase64)
    .digest('base64url');
}

function safeEquals(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

function encodeSession(payload: AdminSessionPayload): string {
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = sign(base64Payload);
  return `${base64Payload}.${signature}`;
}

function decodeSession(value: string | undefined | null): AdminSessionPayload | null {
  if (!value) {
    return null;
  }

  const [base64Payload, providedSignature] = value.split('.');

  if (!base64Payload || !providedSignature) {
    return null;
  }

  const expectedSignature = sign(base64Payload);
  if (!safeEquals(providedSignature, expectedSignature)) {
    return null;
  }

  let payload: AdminSessionPayload;
  try {
    payload = JSON.parse(
      Buffer.from(base64Payload, 'base64url').toString('utf8')
    ) as AdminSessionPayload;
  } catch {
    return null;
  }

  if (!payload.username || !payload.issuedAt || !payload.expiresAt || !payload.nonce) {
    return null;
  }

  if (payload.expiresAt <= Date.now()) {
    return null;
  }

  return payload;
}

function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge,
  };
}

export async function setAdminSessionCookie(username: string): Promise<void> {
  const now = Date.now();
  const payload: AdminSessionPayload = {
    username,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_SECONDS * 1000,
    nonce: randomBytes(16).toString('base64url'),
  };

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, encodeSession(payload), sessionCookieOptions(SESSION_TTL_SECONDS));
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, '', sessionCookieOptions(0));
}

export function getAdminSessionFromCookieValue(
  cookieValue: string | undefined | null
): AdminSessionPayload | null {
  return decodeSession(cookieValue);
}

export async function getAdminSessionFromCookies(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  return decodeSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}
