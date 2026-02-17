import type {Locale} from '@/i18n/routing';
import {getAdminCredentialsOrNull} from '@/lib/auth/config';
import {getAdminSessionFromCookies} from '@/lib/auth/session';
import {redirect} from 'next/navigation';

function normalizeIdentity(value: string): string {
  return value.trim().toLowerCase();
}

export async function requireAdminUser(locale: Locale): Promise<{username: string}> {
  const configured = getAdminCredentialsOrNull();
  if (!configured) {
    redirect(`/${locale}/forbidden`);
  }

  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect(`/${locale}/login`);
  }

  if (normalizeIdentity(session.username) !== normalizeIdentity(configured.username)) {
    redirect(`/${locale}/forbidden`);
  }

  return {username: session.username};
}
