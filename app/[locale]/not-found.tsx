import {Link} from '@/i18n/navigation';
import {getLocale, getTranslations} from 'next-intl/server';

export default async function LocaleNotFoundPage() {
  const locale = await getLocale();
  const t = await getTranslations({locale, namespace: 'notFound'});

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-cyan-100 bg-white px-6 py-16 text-center shadow-sm">
      <p className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-800">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {t('title')}
      </h1>
      <p className="mt-3 text-slate-700">{t('description')}</p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
      >
        {t('goHome')}
      </Link>
    </section>
  );
}
