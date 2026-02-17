'use client';

import {useRouter} from '@/i18n/navigation';
import {useTranslations} from 'next-intl';
import {FormEvent, useState} from 'react';

type Status =
  | {type: 'idle'; message: string}
  | {type: 'error'; message: string};

export default function AdminLoginPage() {
  const t = useTranslations('auth');
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [status, setStatus] = useState<Status>({type: 'idle', message: ''});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    setIsPending(true);
    setStatus({type: 'idle', message: ''});

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({password}),
      });

      if (response.ok) {
        router.push('/admin');
        router.refresh();
        return;
      }

      if (response.status === 429) {
        setStatus({type: 'error', message: t('status.invalidCredentials')});
        return;
      }

      setStatus({type: 'error', message: t('status.invalidCredentials')});
    } catch {
      setStatus({type: 'error', message: t('status.validation')});
    } finally {
      setIsPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-3xl border border-cyan-100 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('loginTitle')}</h1>
      <p className="mt-2 text-sm text-slate-700">{t('loginIntro')}</p>

      {status.type === 'error' ? (
        <p
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          role="alert"
        >
          {status.message}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('passwordLabel')}</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            required
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-full bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? `${t('loginButton')}...` : t('loginButton')}
        </button>
      </form>
    </section>
  );
}
