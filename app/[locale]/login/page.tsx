import type {Metadata} from 'next';
import {loginAdminAction} from '@/actions/admin';
import {getOrCreateCsrfToken} from '@/lib/auth/csrf';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type LoginPageProps = {
  params: LocalePageParams;
  searchParams: SearchParams;
};

const knownStatuses = [
  'validation',
  'config',
  'invalidCredentials',
  'forbidden',
  'loggedOut',
] as const;

type LoginStatus = (typeof knownStatuses)[number];

function pickStatus(value: string | string[] | undefined): LoginStatus | null {
  const single = Array.isArray(value) ? value[0] : value;

  if (!single) {
    return null;
  }

  return knownStatuses.includes(single as LoginStatus)
    ? (single as LoginStatus)
    : null;
}

function pickSingle(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }

  return value ?? '';
}

export async function generateMetadata({params}: LoginPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'login', '/login');
}

export default async function LoginPage({params, searchParams}: LoginPageProps) {
  const [{locale}, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const t = await getTranslations({locale, namespace: 'auth'});
  const csrfToken = await getOrCreateCsrfToken();
  const status = pickStatus(resolvedSearchParams.status);
  const nextPath = pickSingle(resolvedSearchParams.next);

  return (
    <section className="mx-auto max-w-md rounded-3xl border border-cyan-100 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('loginTitle')}</h1>
      <p className="mt-2 text-sm text-slate-700">{t('loginIntro')}</p>

      {status ? (
        <p className="mt-4 rounded-xl border border-cyan-100 bg-cyan-50 px-3 py-2 text-sm text-cyan-900" role="status">
          {t(`status.${status}`)}
        </p>
      ) : null}

      <form action={loginAdminAction} className="mt-6 space-y-4">
        <input type="hidden" name="locale" value={locale} readOnly />
        <input type="hidden" name="nextPath" value={nextPath} readOnly />
        <input type="hidden" name="csrfToken" value={csrfToken} readOnly />

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('usernameLabel')}</span>
          <input
            name="username"
            type="text"
            autoComplete="username"
            required
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('passwordLabel')}</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-full bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800"
        >
          {t('loginButton')}
        </button>
      </form>

      <Link
        href="/"
        className="mt-5 inline-block text-sm font-medium text-cyan-800 transition hover:text-cyan-900"
      >
        {t('backHome')}
      </Link>
    </section>
  );
}
