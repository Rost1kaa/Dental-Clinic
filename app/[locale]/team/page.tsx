import type {Metadata} from 'next';
import {DoctorsGrid} from '@/components/sections/doctors-grid';
import {PageHero} from '@/components/ui/page-hero';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type TeamPageProps = {
  params: LocalePageParams;
};

export const revalidate = 300;

export async function generateMetadata({params}: TeamPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'team', '/team');
}

export default async function TeamPage({params}: TeamPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'team'});

  return (
    <div className="space-y-10">
      <PageHero title={t('pageTitle')} description={t('pageIntro')} />
      <DoctorsGrid locale={locale} />

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">{t('highlights.multilingual.title')}</h2>
          <p className="mt-2 text-sm text-slate-700">{t('highlights.multilingual.description')}</p>
        </article>
        <article className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">{t('highlights.digital.title')}</h2>
          <p className="mt-2 text-sm text-slate-700">{t('highlights.digital.description')}</p>
        </article>
        <article className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">{t('highlights.supportive.title')}</h2>
          <p className="mt-2 text-sm text-slate-700">{t('highlights.supportive.description')}</p>
        </article>
      </section>
    </div>
  );
}
