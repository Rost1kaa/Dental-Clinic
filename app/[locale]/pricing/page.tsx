import type {Metadata} from 'next';
import {services} from '@/data/services';
import {PageHero} from '@/components/ui/page-hero';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type PricingPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({params}: PricingPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'pricing', '/pricing');
}

export default async function PricingPage({params}: PricingPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'pricing'});
  const servicesT = await getTranslations({locale, namespace: 'services'});
  const common = await getTranslations({locale, namespace: 'common'});

  return (
    <div className="space-y-10">
      <PageHero title={t('title')} description={t('intro')} />

      <section className="overflow-hidden rounded-2xl border border-cyan-100 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-cyan-100">
          <thead className="bg-cyan-50/80">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.service')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.duration')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.priceRange')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cyan-100">
            {services.map((service) => (
              <tr key={service.slug}>
                <td className="px-4 py-4 text-sm font-medium text-slate-900">
                  {servicesT(`items.${service.translationKey}.title`)}
                </td>
                <td className="px-4 py-4 text-sm text-slate-700">
                  {t('table.minutes', {minutes: service.durationMinutes})}
                </td>
                <td className="px-4 py-4 text-sm text-cyan-800">{service.priceRange}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl border border-cyan-200 bg-cyan-700 p-6 text-white shadow-sm">
        <h2 className="text-xl font-bold">{t('cta.title')}</h2>
        <p className="mt-2 text-cyan-50">{t('cta.description')}</p>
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
