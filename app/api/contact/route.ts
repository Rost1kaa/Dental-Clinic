import {NextRequest, NextResponse} from 'next/server';
import {isSameOriginRequest} from '@/lib/security/same-origin';
import {contactProxySchema} from '@/lib/validation/contact';

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

declare global {
  var __contactRateLimitStore: Map<string, RateLimitEntry> | undefined;
}

const rateLimitStore =
  globalThis.__contactRateLimitStore ?? new Map<string, RateLimitEntry>();
globalThis.__contactRateLimitStore = rateLimitStore;

function readPositiveIntEnv(name: string, fallback: number): number {
  const rawValue = process.env[name];
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

const RATE_LIMIT_WINDOW_MS = readPositiveIntEnv(
  'FORM_RATE_LIMIT_WINDOW_MS',
  10 * 60 * 1000
);
const RATE_LIMIT_MAX_REQUESTS = readPositiveIntEnv('FORM_RATE_LIMIT_MAX_REQUESTS', 5);
const MIN_SUBMISSION_MS = readPositiveIntEnv('FORM_MIN_SUBMISSION_MS', 800);

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const [first] = forwardedFor.split(',');
    return first.trim();
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }

  return 'unknown';
}

function cleanupRateLimits(now: number): void {
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  cleanupRateLimits(now);

  const existing = rateLimitStore.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(ip, {count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS});
    return false;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  existing.count += 1;
  rateLimitStore.set(ip, existing);
  return false;
}

function methodNotAllowed(): NextResponse {
  return NextResponse.json(
    {ok: false, message: 'Method not allowed'},
    {status: 405}
  );
}

export function GET() {
  return methodNotAllowed();
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ok: false, message: 'Invalid origin'}, {status: 403});
  }

  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {ok: false, message: 'Invalid request body'},
      {status: 400}
    );
  }

  const parsed = contactProxySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {ok: false, message: 'Invalid form data'},
      {status: 400}
    );
  }

  const {company, formStartedAt} = parsed.data;

  if (company.trim().length > 0) {
    return NextResponse.json({ok: false, message: 'Invalid form data'}, {status: 400});
  }

  if (Date.now() - formStartedAt < MIN_SUBMISSION_MS) {
    return NextResponse.json(
      {ok: false, message: 'Please wait a moment and try again'},
      {status: 400}
    );
  }

  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {ok: false, message: 'Too many requests. Try again later.'},
      {status: 429}
    );
  }

  const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT;
  if (!formspreeEndpoint) {
    return NextResponse.json(
      {ok: false, message: 'Failed to deliver message'},
      {status: 500}
    );
  }

  const {name, email, phone, message, locale} = parsed.data;
  const localeLabel = locale === 'ka' ? 'KA' : 'EN';
  const formattedMessage = [
    `New contact request from Cyan Smile (${localeLabel})`,
    `Name: ${name}`,
    `Phone: ${phone || '-'}`,
    `Email: ${email}`,
    '',
    'Message:',
    message,
  ].join('\n');

  let formspreeResponse: Response;
  try {
    formspreeResponse = await fetch(formspreeEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        subject: `New Contact Request — Cyan Smile (${localeLabel})`,
        name,
        email,
        phone: phone || '',
        locale,
        message: formattedMessage,
      }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      {ok: false, message: 'Failed to deliver message'},
      {status: 502}
    );
  }

  if (!formspreeResponse.ok) {
    return NextResponse.json(
      {ok: false, message: 'Failed to deliver message'},
      {status: 502}
    );
  }

  return NextResponse.json({ok: true}, {status: 200});
}
