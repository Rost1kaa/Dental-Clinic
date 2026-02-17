import type {Locale} from '@/i18n/routing';
import {ADMIN_SESSION_COOKIE_NAME, verifyAdminToken} from '@/lib/admin-auth';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';

export async function requireAdminUser(locale: Locale): Promise<{username: string}> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE_NAME)?.value;
  const validSession = verifyAdminToken(token);
  if (!validSession) {
    redirect(`/${locale}/admin/login`);
  }

  const configuredUsername =
    process.env.ADMIN_USERNAME?.trim() ??
    process.env.ADMIN_EMAIL?.trim() ??
    'admin';

  return {username: configuredUsername};
}
