import type {Metadata} from 'next';
import {FAQAccordion} from '@/components/sections/faq-accordion';
import {HeroSection} from '@/components/sections/hero-section';
import {ServicesGrid} from '@/components/sections/services-grid';
import {DoctorsGrid} from '@/components/sections/doctors-grid';
import {PatientStoriesMarquee} from '@/components/sections/PatientStoriesMarquee';
import {LocalBusinessJsonLd} from '@/components/seo/local-business-json-ld';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type HomePageProps = {
  params: LocalePageParams;
};

export const revalidate = 300;

export async function generateMetadata({params}: HomePageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'home', '');
}

export default async function HomePage({params}: HomePageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'home'});
  const normalizedLocale = locale === 'en' ? 'en' : 'ka';

  return (
    <>
      <LocalBusinessJsonLd locale={locale} />
      <HeroSection locale={locale} />

      <div className="mt-14 space-y-16">
        <ServicesGrid locale={locale} featuredOnly showViewAll />
        <DoctorsGrid locale={locale} compact />
        <PatientStoriesMarquee locale={normalizedLocale} />
        <FAQAccordion locale={locale} compact />

        <section className="rounded-3xl border border-cyan-200 bg-cyan-700 p-7 text-white shadow-sm sm:p-10">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t('cta.title')}
          </h2>
          <p className="mt-3 max-w-2xl text-cyan-50">{t('cta.description')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/appointment"
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {t('cta.primary')}
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-cyan-200 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {t('cta.secondary')}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
