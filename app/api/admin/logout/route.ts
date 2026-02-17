import {NextRequest, NextResponse} from 'next/server';
import {
  ADMIN_SESSION_COOKIE_NAME,
  getAdminSessionCookieOptions,
} from '@/lib/admin-auth';
import {isSameOriginRequest} from '@/lib/security/same-origin';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ok: false, message: 'Invalid origin'}, {status: 403});
  }

  const response = NextResponse.json({ok: true}, {status: 200});
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, '', {
    ...getAdminSessionCookieOptions(),
    maxAge: 0,
  });
  return response;
}
