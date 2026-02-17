import {compare} from 'bcryptjs';
import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {
  ADMIN_SESSION_COOKIE_NAME,
  getAdminSessionCookieOptions,
  signAdminToken,
} from '@/lib/admin-auth';
import {getClientIpFromRequest} from '@/lib/security/request-ip';

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;

type LoginRateLimitEntry = {
  count: number;
  resetAt: number;
};

declare global {
  var __cyanAdminLoginRateLimitStore:
    | Map<string, LoginRateLimitEntry>
    | undefined;
}

const rateLimitStore =
  globalThis.__cyanAdminLoginRateLimitStore ??
  new Map<string, LoginRateLimitEntry>();
globalThis.__cyanAdminLoginRateLimitStore = rateLimitStore;

const loginSchema = z.object({
  password: z.string().min(1).max(200),
});

function cleanupLoginRateLimit(now: number): void {
  for (const [key, value] of rateLimitStore.entries()) {
    if (value.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  cleanupLoginRateLimit(now);

  const existing = rateLimitStore.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(ip, {count: 1, resetAt: now + LOGIN_WINDOW_MS});
    return true;
  }

  if (existing.count >= LOGIN_MAX_ATTEMPTS) {
    return false;
  }

  existing.count += 1;
  rateLimitStore.set(ip, existing);
  return true;
}

function invalidCredentialsResponse() {
  return NextResponse.json(
    {ok: false, message: 'Invalid credentials'},
    {status: 401}
  );
}

export async function POST(request: NextRequest) {
  const ip = getClientIpFromRequest(request);
  if (!checkLoginRateLimit(ip)) {
    return NextResponse.json(
      {ok: false, message: 'Too many attempts. Try again later.'},
      {status: 429}
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {ok: false, message: 'Invalid request payload'},
      {status: 400}
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {ok: false, message: 'Invalid request payload'},
      {status: 400}
    );
  }

  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? '';
  if (!configuredHash) {
    return NextResponse.json(
      {ok: false, message: 'Admin auth is not configured'},
      {status: 500}
    );
  }

  const validPassword = await compare(parsed.data.password, configuredHash);
  if (!validPassword) {
    return invalidCredentialsResponse();
  }

  const token = signAdminToken();
  if (!token) {
    return NextResponse.json(
      {ok: false, message: 'Admin auth is not configured'},
      {status: 500}
    );
  }

  const response = NextResponse.json({ok: true}, {status: 200});
  response.cookies.set(
    ADMIN_SESSION_COOKIE_NAME,
    token,
    getAdminSessionCookieOptions()
  );

  return response;
}
