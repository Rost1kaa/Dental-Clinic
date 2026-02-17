import createMiddleware from 'next-intl/middleware';
import {hasLocale} from 'next-intl';
import {NextRequest, NextResponse} from 'next/server';
import {routing, type Locale} from './i18n/routing';
import {buildSecurityHeaders, createCspNonce} from './lib/csp';

const handleI18nRouting = createMiddleware(routing);
const localeCookieName = 'CYAN_LOCALE';
const localeCookieMaxAge = 60 * 60 * 24 * 365;

function withNonceRequest(request: NextRequest, nonce: string): NextRequest {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);

  return new NextRequest(request.url, {
    method: request.method,
    headers: requestHeaders,
  });
}

function getLocaleFromPath(pathname: string): Locale | null {
  const [, maybeLocale] = pathname.split('/');

  if (hasLocale(routing.locales, maybeLocale)) {
    return maybeLocale;
  }

  return null;
}

function setLocaleCookie(response: NextResponse, locale: Locale) {
  response.cookies.set({
    name: localeCookieName,
    value: locale,
    maxAge: localeCookieMaxAge,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    path: '/',
  });
}

function redirectWithLocale(
  request: NextRequest,
  pathname: string,
  locale: Locale
): NextResponse {
  const response = NextResponse.redirect(new URL(pathname, request.url));
  setLocaleCookie(response, locale);
  return response;
}

function applySecurityHeaders(response: NextResponse, nonce: string): NextResponse {
  const headers = buildSecurityHeaders({
    nonce,
    isDevelopment: process.env.NODE_ENV !== 'production',
    formspreeEndpoint: process.env.FORMSPREE_ENDPOINT,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  });

  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }

  response.headers.set('x-nonce', nonce);
  return response;
}

function buildLocalePathname(pathname: string, search: string): string {
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return '/ka';
  }

  const [first, ...rest] = segments;
  const looksLikeLocale = /^[a-z]{2}$/i.test(first);
  const localizedPath = looksLikeLocale
    ? `/ka${rest.length > 0 ? `/${rest.join('/')}` : ''}`
    : `/ka/${segments.join('/')}`;

  return `${localizedPath}${search}`;
}

export default async function middleware(request: NextRequest) {
  const nonce = createCspNonce();
  const requestWithNonce = withNonceRequest(request, nonce);

  if (requestWithNonce.nextUrl.pathname === '/') {
    return applySecurityHeaders(
      redirectWithLocale(requestWithNonce, '/ka', 'ka'),
      nonce
    );
  }

  const locale = getLocaleFromPath(requestWithNonce.nextUrl.pathname);
  if (!locale) {
    const destination = buildLocalePathname(
      requestWithNonce.nextUrl.pathname,
      requestWithNonce.nextUrl.search
    );
    return applySecurityHeaders(
      redirectWithLocale(requestWithNonce, destination, 'ka'),
      nonce
    );
  }

  const response = handleI18nRouting(requestWithNonce);
  setLocaleCookie(response, locale);

  return applySecurityHeaders(response, nonce);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
