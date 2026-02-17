import type {Metadata} from 'next';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type ForbiddenPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({params}: ForbiddenPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'forbidden', '/forbidden');
}

export default async function ForbiddenPage({params}: ForbiddenPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'auth'});

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-cyan-100 bg-white p-7 text-center shadow-sm sm:p-10">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t('forbiddenTitle')}</h1>
      <p className="mt-3 text-slate-700">{t('forbiddenDescription')}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/admin/login"
          className="rounded-full bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800"
        >
          {t('loginButton')}
        </Link>
        <Link
          href="/"
          className="rounded-full border border-cyan-300 px-5 py-2.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50"
        >
          {t('backHome')}
        </Link>
      </div>
    </section>
  );
}
