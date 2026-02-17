import type {Metadata} from 'next';
import {FAQJsonLd} from '@/components/seo/faq-json-ld';
import {FAQAccordion} from '@/components/sections/faq-accordion';
import {PageHero} from '@/components/ui/page-hero';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type FAQPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({params}: FAQPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'faq', '/faq');
}

export default async function FAQPage({params}: FAQPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'faq'});
  const common = await getTranslations({locale, namespace: 'common'});

  return (
    <div className="space-y-10">
      <FAQJsonLd locale={locale} />
      <PageHero title={t('pageTitle')} description={t('pageIntro')} />
      <FAQAccordion locale={locale} />

      <section className="rounded-2xl border border-cyan-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">{t('stillNeedHelpTitle')}</h2>
        <p className="mt-2 text-slate-700">{t('stillNeedHelpDescription')}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="rounded-full bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800"
          >
            {common('contactUs')}
          </Link>
          <Link
            href="/appointment"
            className="rounded-full border border-cyan-300 px-5 py-2.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50"
          >
            {common('bookAppointment')}
          </Link>
        </div>
      </section>
    </div>
  );
}
