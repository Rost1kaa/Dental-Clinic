import {compare} from 'bcryptjs';
import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {
  ADMIN_SESSION_COOKIE_NAME,
  getAdminSessionCookieOptions,
  signAdminToken,
} from '@/lib/admin-auth';
import {getClientIpFromRequest} from '@/lib/security/request-ip';
import {isSameOriginRequest} from '@/lib/security/same-origin';

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 10 * 60 * 1000;
const BASE_BACKOFF_MS = 300;
const MAX_BACKOFF_MS = 5000;

type LoginAttemptEntry = {
  count: number;
  resetAt: number;
  lockUntil: number;
};

declare global {
  var __cyanAdminLoginAttemptStore: Map<string, LoginAttemptEntry> | undefined;
}

const attemptStore =
  globalThis.__cyanAdminLoginAttemptStore ?? new Map<string, LoginAttemptEntry>();
globalThis.__cyanAdminLoginAttemptStore = attemptStore;

const loginSchema = z.object({
  password: z.string().min(1).max(200),
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function cleanupAttempts(now: number): void {
  for (const [key, entry] of attemptStore.entries()) {
    if (entry.resetAt <= now && entry.lockUntil <= now) {
      attemptStore.delete(key);
    }
  }
}

function getOrCreateAttemptEntry(ip: string, now: number): LoginAttemptEntry {
  const existing = attemptStore.get(ip);
  if (!existing || existing.resetAt <= now) {
    const created: LoginAttemptEntry = {
      count: 0,
      resetAt: now + LOGIN_WINDOW_MS,
      lockUntil: 0,
    };
    attemptStore.set(ip, created);
    return created;
  }

  return existing;
}

function calculateBackoffMs(attemptCount: number): number {
  if (attemptCount <= 0) {
    return 0;
  }

  const delay = BASE_BACKOFF_MS * 2 ** (attemptCount - 1);
  return Math.min(delay, MAX_BACKOFF_MS);
}

function registerFailedAttempt(ip: string, now: number): LoginAttemptEntry {
  const entry = getOrCreateAttemptEntry(ip, now);
  entry.count += 1;

  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    entry.lockUntil = now + LOCKOUT_MS;
  }

  attemptStore.set(ip, entry);
  return entry;
}

function clearAttempts(ip: string): void {
  attemptStore.delete(ip);
}

function invalidCredentialsResponse() {
  return NextResponse.json({ok: false, message: 'Invalid credentials'}, {status: 401});
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ok: false, message: 'Invalid origin'}, {status: 403});
  }

  const now = Date.now();
  cleanupAttempts(now);

  const ip = getClientIpFromRequest(request);
  const current = getOrCreateAttemptEntry(ip, now);

  if (current.lockUntil > now) {
    return NextResponse.json(
      {ok: false, message: 'Too many attempts. Try again later.'},
      {status: 429}
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ok: false, message: 'Invalid request payload'}, {status: 400});
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ok: false, message: 'Invalid request payload'}, {status: 400});
  }

  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? '';
  if (!configuredHash) {
    return NextResponse.json({ok: false, message: 'Admin auth is not configured'}, {status: 500});
  }

  const validPassword = await compare(parsed.data.password, configuredHash);
  if (!validPassword) {
    const failed = registerFailedAttempt(ip, now);
    const delayMs = calculateBackoffMs(failed.count);
    if (delayMs > 0) {
      await sleep(delayMs);
    }

    if (failed.lockUntil > now) {
      return NextResponse.json(
        {ok: false, message: 'Too many attempts. Try again later.'},
        {status: 429}
      );
    }

    return invalidCredentialsResponse();
  }

  const token = signAdminToken();
  if (!token) {
    return NextResponse.json({ok: false, message: 'Admin auth is not configured'}, {status: 500});
  }

  clearAttempts(ip);

  const response = NextResponse.json({ok: true}, {status: 200});
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, token, getAdminSessionCookieOptions());

  return response;
}
