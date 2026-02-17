import 'server-only';

import {randomBytes, timingSafeEqual} from 'crypto';
import {cookies} from 'next/headers';
import type {NextRequest} from 'next/server';
import {CSRF_COOKIE_NAME} from './constants';

function csrfCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge,
  };
}

function createToken(): string {
  return randomBytes(24).toString('base64url');
}

function safeTokenEqual(expected: string, actual: string): boolean {
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, actualBuffer);
}

export async function getOrCreateCsrfToken(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CSRF_COOKIE_NAME)?.value;

  if (existing) {
    return existing;
  }

  const token = createToken();
  cookieStore.set(CSRF_COOKIE_NAME, token, csrfCookieOptions(60 * 60 * 8));
  return token;
}

export async function isValidCsrfToken(submittedToken: unknown): Promise<boolean> {
  if (typeof submittedToken !== 'string' || submittedToken.length < 12) {
    return false;
  }

  const cookieStore = await cookies();
  const expected = cookieStore.get(CSRF_COOKIE_NAME)?.value;

  if (!expected) {
    return false;
  }

  return safeTokenEqual(expected, submittedToken);
}

export function isValidCsrfTokenForRequest(
  request: NextRequest,
  submittedToken: string | null
): boolean {
  if (!submittedToken || submittedToken.length < 12) {
    return false;
  }

  const expected = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  if (!expected) {
    return false;
  }

  return safeTokenEqual(expected, submittedToken);
}
