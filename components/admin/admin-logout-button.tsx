'use client';

import {useRouter} from '@/i18n/navigation';
import {useTranslations} from 'next-intl';
import {useState} from 'react';

export function AdminLogoutButton() {
  const t = useTranslations('admin');
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleLogout() {
    if (isPending) {
      return;
    }

    setIsPending(true);

    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
      });
    } catch {
      // Even if logout request fails, force navigation to login screen.
    } finally {
      router.replace('/admin/login');
      router.refresh();
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isPending}
      className="rounded-full border border-cyan-300 px-4 py-2 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {isPending ? `${t('logout')}...` : t('logout')}
    </button>
  );
}
