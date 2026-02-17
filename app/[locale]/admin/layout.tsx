import {logoutAdminAction} from '@/actions/admin';
import {getOrCreateCsrfToken} from '@/lib/auth/csrf';
import {Link} from '@/i18n/navigation';
import {normalizeLocale} from '@/i18n/routing';
import {requireAdminUser} from '@/lib/auth/require-admin';
import {getTranslations} from 'next-intl/server';

type AdminLayoutProps = {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
};

const adminTabs = [
  {href: '/admin', key: 'dashboard'},
  {href: '/admin/appointments', key: 'appointments'},
  {href: '/admin/doctors', key: 'doctors'},
] as const;

export default async function AdminLayout({children, params}: AdminLayoutProps) {
  const {locale: localeParam} = await params;
  const locale = normalizeLocale(localeParam);
  const csrfToken = await getOrCreateCsrfToken();
  await requireAdminUser(locale);
  const t = await getTranslations({locale, namespace: 'admin'});

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('title')}</h1>
            <p className="mt-1 text-sm text-slate-700">{t('subtitle')}</p>
          </div>

          <form action={logoutAdminAction}>
            <input type="hidden" name="locale" value={locale} readOnly />
            <input type="hidden" name="csrfToken" value={csrfToken} readOnly />
            <button
              type="submit"
              className="rounded-full border border-cyan-300 px-4 py-2 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50"
            >
              {t('logout')}
            </button>
          </form>
        </div>

        <nav className="mt-5" aria-label={t('tabsLabel')}>
          <ul className="flex flex-wrap gap-2">
            {adminTabs.map((tab) => (
              <li key={tab.key}>
                <Link
                  href={tab.href}
                  className="inline-flex rounded-full border border-cyan-200 px-4 py-2 text-sm font-medium text-slate-800 transition hover:border-cyan-300 hover:bg-cyan-50"
                >
                  {t(`tabs.${tab.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {children}
    </div>
  );
}
