import type {Metadata} from 'next';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import {normalizeLocale} from '@/i18n/routing';
import {getTranslations} from 'next-intl/server';

type AdminDashboardPageProps = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: AdminDashboardPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'admin', '/admin');
}

export default async function AdminDashboardPage({params}: AdminDashboardPageProps) {
  const {locale: localeParam} = await params;
  const locale = normalizeLocale(localeParam);
  const t = await getTranslations({locale, namespace: 'admin'});

  return (
    <section className="grid gap-4 md:grid-cols-2">
      <article className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">{t('cards.appointmentsTitle')}</h2>
        <p className="mt-2 text-sm text-slate-700">{t('cards.appointmentsDescription')}</p>
        <Link
          href="/admin/appointments"
          className="mt-4 inline-flex rounded-full bg-cyan-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-800"
        >
          {t('cards.appointmentsCta')}
        </Link>
      </article>

      <article className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">{t('cards.doctorsTitle')}</h2>
        <p className="mt-2 text-sm text-slate-700">{t('cards.doctorsDescription')}</p>
        <Link
          href="/admin/doctors"
          className="mt-4 inline-flex rounded-full bg-cyan-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-800"
        >
          {t('cards.doctorsCta')}
        </Link>
      </article>
    </section>
  );
}
