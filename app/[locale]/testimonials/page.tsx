import type {Metadata} from 'next';
import {TestimonialsRail} from '@/components/sections/testimonials-rail';
import {PageHero} from '@/components/ui/page-hero';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type TestimonialsPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({
  params,
}: TestimonialsPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'testimonials', '/testimonials');
}

export default async function TestimonialsPage({params}: TestimonialsPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'testimonials'});
  const common = await getTranslations({locale, namespace: 'common'});

  return (
    <div className="space-y-10">
      <PageHero title={t('pageTitle')} description={t('pageIntro')} />
      <TestimonialsRail locale={locale} headingLevel="h1" />

      <section className="rounded-2xl border border-cyan-200 bg-cyan-700 p-6 text-white shadow-sm">
        <h2 className="text-xl font-bold">{t('ctaTitle')}</h2>
        <p className="mt-2 text-cyan-50">{t('ctaDescription')}</p>
        <Link
          href="/appointment"
          className="mt-5 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50"
        >
          {common('bookAppointment')}
        </Link>
      </section>
    </div>
  );
}
