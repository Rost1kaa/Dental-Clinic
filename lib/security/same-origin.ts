import {headers} from 'next/headers';
import type {NextRequest} from 'next/server';
import {getSiteOrigin} from '@/lib/site-url';

export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) {
    return true;
  }

  const trustedOrigins = new Set<string>([request.nextUrl.origin, getSiteOrigin()]);
  return trustedOrigins.has(origin);
}

export async function isSameOriginServerAction(): Promise<boolean> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get('origin');
  if (!origin) {
    return true;
  }

  const forwardedHost =
    requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
  const forwardedProto =
    requestHeaders.get('x-forwarded-proto') ??
    (process.env.NODE_ENV === 'production' ? 'https' : 'http');

  const trustedOrigins = new Set<string>([getSiteOrigin()]);
  if (forwardedHost) {
    trustedOrigins.add(`${forwardedProto}://${forwardedHost}`);
  }

  return trustedOrigins.has(origin);
}
